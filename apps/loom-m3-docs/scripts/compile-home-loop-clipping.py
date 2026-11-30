import argparse
import json
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory

import cv2
import numpy as np


@dataclass(frozen=True)
class Contour:
    index: int
    color: int
    coordinates: list[int]
    left: float
    top: float
    right: float
    bottom: float

    @property
    def bounds_area(self):
        return (self.right - self.left) * (self.bottom - self.top)

    @property
    def height(self):
        return self.bottom - self.top


def contours(frame, scale):
    result = []
    for index, (color, *coordinates) in enumerate(frame):
        points = np.asarray(coordinates, dtype=np.float32).reshape(-1, 2) / scale
        if not cv2.contourArea(points):
            continue
        left, top = points.min(axis=0)
        right, bottom = points.max(axis=0)
        result.append(Contour(index, color, coordinates, left, top, right, bottom))
    return result


def plate_pairs(current, next_frame, edge):
    candidates = []
    for first in current:
        for second in next_frame:
            if first.color != second.color:
                continue
            width = min(first.right, second.right) - max(first.left, second.left)
            height = min(first.bottom, second.bottom) - max(first.top, second.top)
            if width > 0 and height > 0:
                overlap = width * height
                score = overlap / (first.bounds_area + second.bounds_area - overlap)
                candidates.append((score, first, second))

    paired_current, paired_next = set(), set()
    clipped = []
    for _, first, second in sorted(candidates, key=lambda candidate: -candidate[0]):
        if first.index in paired_current or second.index in paired_next:
            continue
        paired_current.add(first.index)
        paired_next.add(second.index)
        if max(first.right, second.right) >= edge:
            clipped.append((first, second))

    return [
        (first, second) for first, second in clipped
        if not any(contains(parent, first) or contains(future_parent, second)
                   for parent, future_parent in clipped)
    ]


def contains(plate, motif):
    return (
        motif.index > plate.index
        and motif.color != plate.color
        and motif.bounds_area < plate.bounds_area
        and motif.left >= plate.left - 1
        and motif.top >= plate.top - 1
        and motif.right <= plate.right + 1
        and motif.bottom <= plate.bottom + 1
    )


def motif_groups(frame, plates):
    groups = {plate.index: {} for plate in plates}
    for motif in frame:
        parents = [plate for plate in plates if contains(plate, motif)]
        if parents:
            plate = min(parents, key=lambda candidate: candidate.bounds_area)
            groups[plate.index].setdefault(motif.color, []).append(motif)
    return groups


@dataclass(frozen=True)
class Motif:
    fill: list[Contour]
    cutouts: list[Contour]

    @property
    def layers(self):
        return self.fill + self.cutouts


def motif_coverage(frame, plate, fill):
    cutouts = [
        contour for contour in frame
        if contour.color == plate.color and any(contains(painted, contour) for painted in fill)
    ]
    return Motif(fill, cutouts)


class Coverage:
    def __init__(self, width, height, scale):
        self.width = width
        self.scale = scale
        self.resolution = 2
        self.shape = (height * self.resolution, width * self.resolution)
        self.y, self.x = np.indices(self.shape, dtype=np.float32) / self.resolution
        self.padding = 16 * self.resolution

    def mask(self, motif):
        mask = np.zeros(self.shape, dtype=np.uint8)
        for contours, paint in ((motif.fill, 1), (motif.cutouts, 0)):
            for contour in contours:
                points = np.asarray(contour.coordinates).reshape(-1, 2) * (256 * self.resolution / self.scale)
                cv2.fillPoly(mask, [np.rint(points).astype(np.int32)], paint, shift=8)
        return mask

    def field(self, mask):
        pad = self.padding
        padded = cv2.copyMakeBorder(mask, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
        interior = cv2.distanceTransform(padded, cv2.DIST_L2, 5)
        exterior = cv2.distanceTransform(1 - padded, cv2.DIST_L2, 5)
        return interior - exterior

    def transport(self, field, plate, left, top, height):
        ratio = plate.height / height
        x = (self.x - left) * ratio + plate.left
        y = (self.y - top) * ratio + plate.top
        sampled = cv2.remap(
            field, x * self.resolution + self.padding, y * self.resolution + self.padding, cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_REPLICATE,
        )
        visibility = np.clip((self.width - x) / 3, 0, 1)
        return sampled / ratio, visibility

    def polygons(self, field):
        mask = (field > 0).astype(np.uint8)
        outlines, _ = cv2.findContours(mask, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        result = []
        for outline in outlines:
            polygon = cv2.approxPolyDP(outline, 0.45 * self.resolution, True).reshape(-1, 2)
            if len(polygon) < 3:
                continue
            polygon[:, 0] += polygon[:, 0] == self.shape[1] - 1
            polygon[:, 1] += polygon[:, 1] == self.shape[0] - 1
            coordinates = np.rint(polygon * (self.scale / self.resolution)).astype(np.int32)
            result.append(coordinates.reshape(-1).tolist())
        return result

    def samples(self, first, second, leaving, entering):
        from_mask = self.mask(leaving) if leaving.fill else None
        to_mask = self.mask(entering) if entering.fill else None
        from_field = self.field(from_mask) if from_mask is not None else None
        to_field = self.field(to_mask) if to_mask is not None else None
        result = [self.polygons(from_mask) if leaving.cutouts else [contour.coordinates for contour in leaving.fill]]
        for step in range(1, 6):
            progress = step / 6
            left = first.left + (second.left - first.left) * progress
            top = first.top + (second.top - first.top) * progress
            height = first.height + (second.height - first.height) * progress
            if from_field is None or to_field is None:
                visible = first if leaving.fill else second
                hidden = second if leaving.fill else first
                motif_left = min(contour.left for contour in leaving.fill or entering.fill)
                offscreen_left = hidden.left + (motif_left - visible.left) * hidden.height / visible.height
                vanish = max(0, self.width - offscreen_left)
                left += vanish * (progress if leaving.fill else 1 - progress)
                field, _ = self.transport(from_field if leaving.fill else to_field, visible, left, top, height)
            else:
                current, current_visibility = self.transport(from_field, first, left, top, height)
                future, future_visibility = self.transport(to_field, second, left, top, height)
                field = current * current_visibility * (1 - progress) + future * future_visibility * progress
            result.append(self.polygons(field))

        result.append(self.polygons(to_mask) if entering.cutouts else [contour.coordinates for contour in entering.fill])
        return result


def compile_motifs(scene):
    edge = scene['width']
    scale = scene['coordinateScale']
    coverage = Coverage(edge, scene['height'], scale)
    frames = [contours(frame, scale) for frame in scene['frames']]
    for frame_index, current in enumerate(frames):
        next_frame = frames[(frame_index + 1) % len(frames)]
        pairs = plate_pairs(current, next_frame, edge)
        current_groups = motif_groups(current, [first for first, _ in pairs])
        next_groups = motif_groups(next_frame, [second for _, second in pairs])
        for first, second in pairs:
            before = current_groups[first.index]
            after = next_groups[second.index]
            for color in sorted(before.keys() | after.keys()):
                leaving = motif_coverage(current, first, before.get(color, []))
                entering = motif_coverage(next_frame, second, after.get(color, []))
                if not any(contour.right >= edge for contour in leaving.fill + entering.fill):
                    continue
                if [contour.coordinates for contour in leaving.layers] == [contour.coordinates for contour in entering.layers]:
                    continue
                yield {
                    'frame': frame_index,
                    'plateFrom': first.index,
                    'plateTo': second.index,
                    'motifFrom': [contour.index for contour in leaving.layers],
                    'motifTo': [contour.index for contour in entering.layers],
                    'color': color,
                    'samples': coverage.samples(first, second, leaving, entering),
                }


def main():
    parser = argparse.ArgumentParser(description='Compile viewport-clipped motif samples with OpenCV and NumPy.')
    assets = Path(__file__).resolve().parents[1] / 'src' / 'assets'
    parser.add_argument('--input', type=Path, default=assets / 'home-loop.json')
    parser.add_argument('--output', type=Path, default=assets / 'home-loop-clipping.json')
    args = parser.parse_args()
    scene = json.loads(args.input.read_text())
    entries = ',\n'.join('  ' + json.dumps(entry, separators=(',', ':')) for entry in compile_motifs(scene))
    with TemporaryDirectory(dir=args.output.parent) as directory:
        output = Path(directory) / args.output.name
        output.write_text(f'[\n{entries}\n]\n', encoding='utf-8')
        output.replace(args.output)


if __name__ == '__main__':
    main()
