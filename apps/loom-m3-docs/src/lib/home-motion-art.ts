import type { Outline } from './motion-outlines'
import { stackReference } from './stack-reference'

interface TileArt {
  background: string
  foreground: string
  shape: Outline
  compact: Outline
  entryRotation: number
  reference?: typeof stackReference
}

const circle = 2 * Math.PI
const compact: Outline = Array.from({ length: 120 }, (_, index) => {
  const angle = index / 120 * circle - Math.PI / 2
  const x = Math.cos(angle)
  const y = Math.sin(angle)
  const radius = (Math.abs(x) ** 2.65 + Math.abs(y) ** 2.65) ** (-1 / 2.65)
  return [325 * x * radius, 270 * y * radius]
})

function fitToBacking(anchors: Outline): Outline {
  const lengths = anchors.map(([x, y], index) => {
    const [nextX, nextY] = anchors[(index + 1) % anchors.length]
    return Math.hypot(nextX - x, nextY - y)
  })
  const perimeter = lengths.reduce((length, edge) => length + edge, 0)
  const origin = Math.atan2(anchors[0][1], anchors[0][0])
  let bearing = 0
  let distance = 0
  const phases = anchors.map(([x, y], index) => {
    bearing = Math.max(bearing, (Math.atan2(y, x) - origin + circle) % circle)
    const phase = .65 * bearing / circle + .35 * distance / perimeter
    distance += lengths[index]
    return phase
  })
  phases.push(1)

  let edge = 0
  return compact.map((_, index) => {
    const phase = index / compact.length
    while (phases[edge + 1] < phase) edge++
    const progress = (phase - phases[edge]) / (phases[edge + 1] - phases[edge])
    const [x, y] = anchors[edge]
    const [nextX, nextY] = anchors[(edge + 1) % anchors.length]
    return [x + (nextX - x) * progress, y + (nextY - y) * progress]
  })
}

function tile(background: string, foreground: string, anchors: Outline, entryRotation = 0): TileArt {
  return { background, foreground, shape: fitToBacking(anchors), compact, entryRotation }
}

const leaf: Outline = [
  [24, -175], [39, -173], [50, -166], [58, -153], [63, -135],
  [60, -111], [36, -50], [38, -37], [43, -39], [52, -47],
  [86, -89], [97, -98], [111, -107], [127, -112], [148, -109],
  [166, -96], [177, -75], [179, -49], [173, -28], [166, -15],
  [147, 2], [115, 18], [107, 30], [113, 43], [150, 73],
  [157, 84], [163, 102], [163, 116], [155, 140], [138, 155],
  [119, 161], [100, 162], [81, 157], [61, 144], [49, 129],
  [19, 75], [16, 78], [14, 90], [5, 163], [-2, 173],
  [-9, 174], [-18, 173], [-24, 165], [-6, 83], [-8, 76],
  [-59, 135], [-98, 163], [-118, 170], [-138, 171], [-155, 166],
  [-168, 156], [-175, 140], [-176, 118], [-166, 92], [-151, 79],
  [-96, 52], [-85, 40], [-87, 35], [-94, 32], [-139, 29],
  [-162, 19], [-171, 9], [-177, -2], [-179, -32], [-172, -53],
  [-157, -68], [-143, -77], [-115, -84], [-98, -83], [-86, -78],
  [-73, -70], [-42, -41], [-35, -37], [-29, -38], [-25, -44],
  [-22, -57], [-26, -114], [-19, -141], [-3, -164], [9, -171],
]

const star: Outline = [
  [-13, -178], [2, -174], [20, -155], [27, -151], [36, -152],
  [66, -164], [75, -163], [83, -158], [89, -149], [95, -125],
  [100, -116], [110, -111], [137, -105], [146, -98], [149, -85],
  [138, -58], [138, -46], [144, -36], [167, -18], [172, -9],
  [169, 3], [149, 25], [145, 34], [146, 47], [159, 80],
  [159, 89], [155, 97], [144, 104], [120, 106], [112, 109],
  [108, 118], [105, 140], [96, 151], [81, 153], [54, 149],
  [45, 155], [31, 172], [19, 177], [7, 174], [-13, 156],
  [-23, 152], [-32, 154], [-56, 167], [-67, 167], [-76, 159],
  [-85, 140], [-92, 132], [-123, 125], [-133, 121], [-138, 114],
  [-140, 106], [-130, 77], [-131, 65], [-139, 54], [-166, 37],
  [-173, 20], [-169, 4], [-147, -18], [-143, -27], [-146, -40],
  [-161, -72], [-161, -84], [-158, -92], [-149, -99], [-128, -105],
  [-120, -110], [-112, -121], [-103, -142], [-96, -150], [-85, -153],
  [-51, -148], [-42, -153], [-25, -173],
]

const drop: Outline = [
  [26, -188], [35, -185], [39, -173], [28, -132], [33, -122],
  [52, -108], [60, -96], [63, -82], [65, -41], [73, -18],
  [91, 6], [131, 36], [152, 58], [161, 78], [163, 100],
  [160, 119], [150, 145], [136, 162], [126, 169], [101, 181],
  [72, 188], [27, 191], [-83, 183], [-112, 175], [-127, 167],
  [-148, 149], [-156, 135], [-161, 118], [-163, 101], [-158, 73],
  [-148, 55], [-133, 41], [-73, 2], [-53, -16], [-43, -42],
  [-37, -81], [-31, -102], [-23, -113], [-1, -123], [5, -128],
  [10, -140], [12, -176], [21, -186],
]

export const homeTiles: readonly TileArt[] = [
  tile('#fa982a', '#b6fe02', leaf),
  {
    background: '#576af9',
    foreground: '#23db32',
    shape: stackReference.last,
    compact,
    entryRotation: 0,
    reference: stackReference,
  },
  tile('#b6fe02', '#cd69f9', star, -Math.PI / 2),
  tile('#23db32', '#576af9', drop),
]
