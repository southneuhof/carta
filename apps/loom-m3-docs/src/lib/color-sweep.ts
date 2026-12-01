import { amberControls, amberKnots, pinkControls, pinkKnots } from './color-sweep-art'
import { outlineTrack } from './motion-outlines'
import { periodicSpline, splineTrack } from './motion-track'

const phaseRate = 24
const cycle = 240
const openingPhase = 32
const stageWidth = 320
const stageHeight = 180
export const colorSweepDuration = cycle / phaseRate

const amber = periodicSpline({ duration: cycle, knots: amberKnots, controls: amberControls })
const [amberWidth, ...amberHeights] = amber.first.map((value, index) => splineTrack(
  [amber.start, value],
  [amber.end, amber.last[index]],
  amber.knots,
  amber.controls.map(pose => pose[index]),
))

const spatialSteps = 72
const bernstein = [1, 5, 10, 10, 5]
const weights = Array.from({ length: spatialSteps }, (_, index) => {
  const x = index / spatialSteps
  return bernstein.map((factor, power) => factor * x ** power * (1 - x) ** (5 - power))
})

export function createColorSweep(context: CanvasRenderingContext2D) {
  const pink = outlineTrack(periodicSpline({ duration: cycle, knots: pinkKnots, controls: pinkControls }))

  return (time: number) => {
    const phase = ((time % colorSweepDuration) * phaseRate + openingPhase) % cycle

    context.save()
    context.scale(3, 3)
    context.fillStyle = '#4d4c00'
    context.fillRect(0, 0, stageWidth, stageHeight)

    context.fillStyle = '#fd80fe'
    context.fill(pink(phase))

    const width = amberWidth(phase)
    const heights = amberHeights.map(sample => sample(phase))
    const path = new Path2D()
    path.moveTo(0, 0)
    for (const [index, coefficients] of weights.entries()) {
      const y = coefficients.reduce((sum, weight, order) => sum + weight * heights[order], 0)
      path.lineTo(width * index / spatialSteps, y)
    }
    path.lineTo(width, 0)
    path.closePath()
    context.fillStyle = '#febc25'
    context.fill(path)
    context.restore()
  }
}
