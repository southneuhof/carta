import { homeTiles } from './home-motion-art'
import { outlineLanding, outlineMorph, outlinePath, outlineTrack } from './motion-outlines'
import { splineTrack } from './motion-track'

export const homeSceneSize = { width: 960, height: 540 }
const tileDuration = 2
const leftWidth = 500
const leftHeight = 510
const rightWidth = 668
const rightHeight = 540
export const homeSceneDuration = tileDuration * homeTiles.length
const openingTime = homeSceneDuration - .81
const landingStart = 1.12
const landingEnd = 1.78
const landingPower = 4
const restingEdge = 805
const restingSize = { width: 650, height: 540 }

type Size = readonly [width: number, height: number]
type SizeKey = readonly [time: number, ...Size]

function sizeTrack(start: SizeKey, end: SizeKey, knots: readonly number[], controls: readonly Size[]) {
  const width = splineTrack([start[0], start[1]], [end[0], end[1]], knots, controls.map(size => size[0]))
  const height = splineTrack([start[0], start[2]], [end[0], end[2]], knots, controls.map(size => size[1]))
  return (time: number) => ({ width: width(time), height: height(time) })
}

const tileEdge = splineTrack(
  [.2, 155], [landingEnd, restingEdge],
  [.48, .67, .79, .875, .958, 1.042, 1.195, 1.445],
  [198, 265, 383, 576, 695, 769],
)

const enteringSize = sizeTrack(
  [.168, leftWidth, leftHeight], [1.6, 650, 540],
  [.35, .51, .64, .718, .791, .903, 1.01, 1.17, 1.33],
  [[420, 425], [264, 304], [234, 191], [224, 182], [326, 273], [551, 458], [594, 489]],
)

const leavingSize = sizeTrack(
  [.25, 650, 540], [1.72, rightWidth, rightHeight],
  [.5, .75, .88, .958, 1.019, 1.09, 1.18, 1.3, 1.49],
  [[594, 495], [523, 429], [357, 297], [359, 292], [433, 377], [559, 471], [601, 500]],
)

const enteringMorph = splineTrack(
  [.738, 0], [1.603, 1],
  [.835, .917, 1, 1.068, 1.17, 1.28, 1.42],
  [.081, .181, .69, .841, .908],
)

const enteringTurn = splineTrack(
  [.861, 0], [1.69, 1],
  [.945, 1.002, 1.095, 1.167, 1.28, 1.4, 1.54],
  [.17, .345, .662, .821, .925],
)

const waitingHeight = splineTrack(
  [.66, 315], [.96, leftHeight],
  [.712, .75, .79, .833, .9],
  [400, 479, 494],
)

const leavingEdgeHeight = splineTrack([.3, rightHeight], [.95, 373], [.48, .65, .75, .851], [507, 497])

type Motif = { path: Path2D; fill: string } & (
  { space: 'tile'; rotation?: number } | { space: 'scene' }
)

function interpolate(from: number, to: number, progress: number) {
  return from + (to - from) * progress
}

export function createHomeScene(context: CanvasRenderingContext2D) {
  const backing = outlinePath(homeTiles[0].compact)
  const landingEdge = tileEdge(landingStart)
  const landingSize = enteringSize(landingStart)
  const landingMorph = enteringMorph(landingStart)
  const tiles = homeTiles.map(tile => {
    const resting: Motif = { path: outlinePath(tile.shape), fill: tile.foreground, space: 'tile' }
    if (tile.reference) {
      const { start } = tile.reference
      const sample = outlineTrack(tile.reference)
      const incoming = (beat: number): Motif | undefined => beat <= start
        ? undefined
        : { path: sample(beat), fill: tile.foreground, space: 'tile' }
      return { ...tile, resting, incoming }
    }

    const morph = outlineMorph(tile.compact, tile.shape)
    const angle = tile.entryRotation * (1 - enteringTurn(landingStart))
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const landing = outlineLanding(morph(landingMorph), tile.shape, ([x, y]) => [
      landingSize.width * (x / 650 * cos - y / 540 * sin),
      landingSize.height * (x / 650 * sin + y / 540 * cos),
    ])

    const incoming = (beat: number, settle: number | undefined): Motif | undefined => {
      if (settle !== undefined) return { path: landing(settle), fill: tile.foreground, space: 'scene' }
      const progress = enteringMorph(beat)
      if (progress === 0) return
      return {
        path: outlinePath(morph(progress)),
        fill: tile.foreground,
        space: 'tile',
        rotation: tile.entryRotation * (1 - enteringTurn(beat)),
      }
    }
    return { ...tile, resting, incoming }
  })

  const paintTile = (left: number, width: number, height: number, fill: string, motif?: Motif) => {
    if (left >= homeSceneSize.width || left + width <= 0) return
    context.save()
    context.translate(left + width / 2, homeSceneSize.height / 2)
    context.scale(width / 650, height / 540)
    context.fillStyle = fill
    context.fill(backing)
    if (motif) {
      context.clip(backing)
      if (motif.space === 'scene') {
        context.scale(650 / width, 540 / height)
      } else if (motif.rotation) {
        context.scale(650, 540)
        context.rotate(motif.rotation)
        context.scale(1 / 650, 1 / 540)
      }
      context.fillStyle = motif.fill
      context.fill(motif.path)
    }
    context.restore()
  }

  return (time: number) => {
    context.fillStyle = '#a3d3ff'
    context.fillRect(0, 0, homeSceneSize.width, homeSceneSize.height)

    const sequence = (time % homeSceneDuration + openingTime) % homeSceneDuration
    const tileIndex = (Math.floor(sequence / tileDuration) + 2) % tiles.length
    const beat = sequence % tileDuration
    const current = tiles[tileIndex]
    const next = tiles[(tileIndex + 1) % tiles.length]
    const waiting = tiles[(tileIndex + 2) % tiles.length]
    const previous = tiles[(tileIndex + tiles.length - 1) % tiles.length]

    const settle = beat < landingStart ? undefined : 1 - (Math.max(0, landingEnd - beat) / (landingEnd - landingStart)) ** landingPower
    const edge = settle === undefined ? tileEdge(beat) : interpolate(landingEdge, restingEdge, settle)
    const arrival = settle === undefined ? enteringSize(beat) : {
      width: interpolate(landingSize.width, restingSize.width, settle),
      height: interpolate(landingSize.height, restingSize.height, settle),
    }
    const departure = leavingSize(beat)
    const waitingSize = waitingHeight(beat)
    const waitingWidth = waitingSize * leftWidth / leftHeight
    const sideSize = leavingEdgeHeight(beat)

    paintTile(edge - arrival.width - waitingWidth, waitingWidth, waitingSize, waiting.foreground)
    const motif = next.incoming(beat, settle)
    paintTile(edge - arrival.width, arrival.width, arrival.height, motif ? next.background : next.foreground, motif)
    paintTile(edge, departure.width, departure.height, current.background, current.resting)
    paintTile(edge + departure.width, sideSize * rightWidth / rightHeight, sideSize, previous.background, previous.resting)
  }
}
