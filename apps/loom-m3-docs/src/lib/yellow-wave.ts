import { motionTrack, splineTrack } from './motion-track'

const stageWidth = 320
const stageHeight = 180
const middle = stageHeight / 2
const phaseRate = 24
const cycle = 53
const openingPhase = 18
export const yellowWaveDuration = cycle / phaseRate

type Gap = readonly [center: number, halfWidth: number, rise: number, fall: number, depth: number]

const gapStart = -23
const gapEnd = 88
const gapKnots = [-17, -9, -2, 7, 15, 20, 24, 28, 31, 35, 40, 46, 53, 60, 66, 71, 76, 81, 85]

function gapTrack([first, ...poses]: readonly [Gap, ...Gap[]]) {
  const last = poses[poses.length - 1]
  const controls = poses.slice(0, -1)
  const [center, halfWidth, rise, fall, depth] = first.map((value, index) => splineTrack(
    [gapStart, value], [gapEnd, last[index]], gapKnots, controls.map(pose => pose[index]),
  ))
  return (time: number): Gap => [center(time), halfWidth(time), rise(time), fall(time), depth(time)]
}

const top = gapTrack([
  [115, 34.4, 6.3, 13.2, 0],
  [125, 10.9, 17.2, 15.4, 51.6],
  [129.1, 19.4, 8.8, 7, 64.8],
  [128.9, 15.6, 10, 8.3, 75],
  [130.6, 18.2, 7.8, 6.8, 84.5],
  [137.9, 21.7, 7.9, 7, 89.5],
  [148.1, 26.5, 8.6, 8.4, 92],
  [168, 37.4, 8.9, 8.7, 92.3],
  [196.5, 52.2, 10.6, 7.2, 89],
  [231.8, 37.4, 11.8, 4.5, 85.7],
  [257.9, 21.5, 7.4, 4.4, 85.3],
  [267.3, 18.6, 4.9, 3, 81.4],
  [271.7, 13.8, 9.3, 6.4, 59.4],
  [272, 14.3, 9.6, 6.4, 61.1],
  [275.2, 17.2, 5.1, 9.7, 83.5],
  [285.4, 25, 7, 18.9, 88.2],
  [303.6, 38.2, 8.9, 17.4, 92.2],
  [321.1, 48.2, 8.4, 13.3, 82.3],
  [350.5, 58.8, 20.8, 5.5, 0],
])

const bottom = gapTrack([
  [118, 31.5, 2.1, 13.1, 0],
  [119.2, 13.7, 13.8, 17.2, 58.8],
  [125.1, 20.6, 9.7, 5.5, 71.2],
  [124.5, 18, 11, 7.5, 76.4],
  [127.1, 20.3, 10.3, 7.1, 82.9],
  [135.1, 24.2, 11.1, 11.4, 89.5],
  [147.4, 31.2, 11.7, 17.8, 90.2],
  [170.7, 46.7, 12.9, 19.5, 88.5],
  [198.1, 60.2, 16.5, 12.7, 89.3],
  [229, 43, 17.9, 7.2, 89.5],
  [253.7, 24.9, 10.9, 4.5, 84.9],
  [262.4, 20.6, 7.4, 2.6, 79.4],
  [266.4, 16.1, 7.8, 4.2, 69.9],
  [266.9, 16.7, 8.2, 2.9, 71.7],
  [270.7, 18.8, 7.4, 12.4, 84.7],
  [283, 28.6, 9.1, 20.2, 90.1],
  [303.4, 43.1, 12, 18.6, 94.2],
  [322.1, 51.7, 6.9, 14.4, 84.3],
  [352.7, 57.6, 11.9, 6.4, 0],
])

const tip = motionTrack([
  [0, 351], [8, 341], [13, 330], [16, 322], [18, 318], [21, 312],
  [25, 304], [28, 298], [29, 297], [30, 297], [32, 307], [34, 314],
  [36, 319], [38, 326], [42, 335], [46, 343], [cycle, 351],
])

const tipWidth = motionTrack([[0, 24], [16, 22], [24, 14], [30, 29], [36, 25], [44, 21], [cycle, 24]])
const tipPower = motionTrack([
  [0, 3], [9, 3], [14, 2.2], [18, 1.53], [20, 1.2], [22, 1.53], [26, 2.2], [31, 3], [cycle, 3],
])
const rim = motionTrack([[0, 0], [18, 0], [33, 4], [48, 0], [cycle, 0]])
const waveOffsets = [-cycle, 0, cycle]
const steps = 180
const positions = Array.from({ length: steps + 1 }, (_, index) => (1 - Math.cos(Math.PI * index / steps)) / 2)

function collectGaps(sample: ReturnType<typeof gapTrack>, phase: number) {
  return waveOffsets
    .map(offset => phase + offset)
    .filter(age => age > gapStart && age < gapEnd)
    .map(sample)
}

function shoulder(amount: number) {
  const foot = .35 / (1 + Math.exp(-(amount + .95) * .85))
  const wall = .65 / (1 + Math.exp(-(amount - .18) * 2.35))
  return foot + wall
}

function edge(x: number, taper: number, rimHeight: number, rimWidth: number, gaps: readonly Gap[]) {
  let distance = rimHeight * Math.exp(-x / rimWidth) - 2
  for (const [center, halfWidth, rise, fall, depth] of gaps) {
    const leading = shoulder((x - center + halfWidth) / rise)
    const trailing = shoulder((center + halfWidth - x) / fall)
    distance += depth * leading * trailing
  }
  return middle - (middle - Math.min(middle, distance)) * taper
}

export function createYellowWave(context: CanvasRenderingContext2D) {
  const lower = new Float64Array(steps)
  return (time: number) => {
    const phase = (time * phaseRate + openingPhase) % cycle
    const end = tip(phase)
    const width = tipWidth(phase)
    const power = tipPower(phase)
    const topGaps = collectGaps(top, phase)
    const bottomGaps = collectGaps(bottom, phase)
    const rimOffset = rim(phase)
    const path = new Path2D()
    path.moveTo(0, edge(0, 1, 31 - rimOffset, 14, topGaps))
    for (let index = 1; index <= steps; index++) {
      const x = end * positions[index]
      const amount = Math.max(0, 1 - (end - x) / width)
      const taper = Math.sqrt(1 - amount ** power)
      path.lineTo(x, edge(x, taper, 31 - rimOffset, 14, topGaps))
      if (index < steps) lower[index] = stageHeight - edge(x, taper, 23 - rimOffset, 10, bottomGaps)
    }
    for (let index = steps - 1; index > 0; index--) {
      path.lineTo(end * positions[index], lower[index])
    }
    path.lineTo(0, stageHeight - edge(0, 1, 23 - rimOffset, 10, bottomGaps))
    path.closePath()

    context.save()
    context.scale(3, 3)
    context.fillStyle = '#ffc103'
    context.fillRect(0, 0, stageWidth, stageHeight)
    context.fillStyle = '#eafe03'
    context.fill(path)
    context.restore()
  }
}
