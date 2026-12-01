import { homeSceneSize } from './home-montage'
import { outlinePath, type Point } from './motion-outlines'
import { periodicSpline, splineTrack } from './motion-track'

const width = 640
const height = 360
const phaseRate = 24
const phaseCount = 48
const openingPhase = 41
const hillLength = 1038.618
const waveNumber = 2 * Math.PI / hillLength
const knots = [0, 4, 8, 12, 16, 19, 21, 23, 25, 27, 30, 34, 38, 42, 45]

export const rollingHillDuration = phaseCount / phaseRate

function cycleTrack(values: readonly number[]) {
  const { start, end, first, last, knots: innerKnots, controls } = periodicSpline({
    duration: phaseCount,
    knots,
    controls: values,
  })
  return splineTrack([start, first], [end, last], innerKnots, controls)
}

const crestPosition = cycleTrack([276.11, 325.33, 377.16, 416.89, 441.30, 442.90, 426.10, 396.22, 359.00, 281.12, 237.28, 204.39, 195.05, 208.22, 238.89])
const fruitPosition = cycleTrack([327.59, 319.91, 310.85, 286.71, 250.14, 207.45, 191.42, 192.75, 225.16, 391.85, 407.00, 436.99, 403.99, 368.98, 341.43])
const fruitSize = cycleTrack([155.38, 155.59, 154.43, 153.06, 145.64, 138.09, 111.97, 80.32, 32.41, 23.79, 71.93, 117.79, 144.06, 151.99, 155.09])
const fruitRotation = cycleTrack([.4800, .8237, 1.2491, 1.6127, 1.9711, 2.2394, 2.1774, 2.1355, 1.2968, .0928, -.3002, -.7598, -.5050, -.2269, .1775])
const leafPosition = cycleTrack([315.54, 321.07, 324.75, 326.60, 327.00, 337.12, 345.74, 306.12, 313.05, 317.16, 312.56, 261.85, 298.16, 305.79, 312.95])
const leafSize = cycleTrack([27.36, 26.49, 27.27, 30.66, 42.72, 75.85, 142.76, 159.58, 149.37, 155.03, 166.46, 140.46, 57.56, 37.50, 28.30])
const leafRotation = cycleTrack([.3063, -.0460, -.4431, -.7118, -.8507, -.7345, -.5301, -.2408, .0163, .0359, .3477, .5471, .7458, .7544, .5828])

function hillHeight(angle: number) {
  return 180.053 - 133.402 * Math.cos(angle) + 7.776 * Math.cos(3 * angle) - .585 * Math.cos(5 * angle)
}

function hillSlope(angle: number) {
  return waveNumber * (133.402 * Math.sin(angle) - 23.328 * Math.sin(3 * angle) + 2.925 * Math.sin(5 * angle))
}

function drawHill(context: CanvasRenderingContext2D, crest: number, { left, right, bottom }: {
  left: number
  right: number
  bottom: number
}) {
  const segments = Math.ceil((right - left) / 40)
  const step = (right - left) / segments
  let angle = (left - crest) * waveNumber
  let y = hillHeight(angle)
  let slope = hillSlope(angle)
  context.beginPath()
  context.moveTo(left, y)
  for (let segment = 1; segment <= segments; segment++) {
    const x = left + step * segment
    angle += step * waveNumber
    const nextY = hillHeight(angle)
    const nextSlope = hillSlope(angle)
    context.bezierCurveTo(
      x - 2 * step / 3, y + slope * step / 3,
      x - step / 3, nextY - nextSlope * step / 3,
      x, nextY,
    )
    y = nextY
    slope = nextSlope
  }
  context.lineTo(right, bottom)
  context.lineTo(left, bottom)
  context.closePath()
  context.fillStyle = '#589500'
  context.fill()
}

type Harmonic = readonly [order: number, cosine: number, sine: number]

interface HillShape {
  fill: string
  edge: 'top' | 'bottom'
  aspect: number
  harmonics: readonly Harmonic[]
  position: ReturnType<typeof cycleTrack>
  size: ReturnType<typeof cycleTrack>
  rotation: ReturnType<typeof cycleTrack>
  turns: 1 | -1
}

function shapePainter(context: CanvasRenderingContext2D, shape: HillShape) {
  const pointCount = 96
  const points = Array.from({ length: pointCount }, (_, index): Point => {
    const angle = index * 2 * Math.PI / pointCount
    let radius = 1
    for (const [order, cosine, sine] of shape.harmonics) {
      radius += cosine * Math.cos(order * angle) + sine * Math.sin(order * angle)
    }
    return [shape.aspect * radius * Math.cos(angle), radius * Math.sin(angle)]
  })
  const path = outlinePath(points)
  const edge = shape.edge === 'top' ? 0 : height
  const direction = shape.edge === 'top' ? -1 : 1
  return (phase: number, angle: number) => {
    const rotation = shape.rotation(phase) + shape.turns * angle
    const scale = shape.size(phase)
    const sine = Math.sin(rotation)
    const cosine = Math.cos(rotation)
    let reach = 0
    for (const [x, y] of points) {
      reach = Math.max(reach, direction * (x * sine + y * cosine))
    }
    context.save()
    context.translate(shape.position(phase), edge - direction * reach * scale)
    context.rotate(rotation)
    context.scale(scale, scale)
    context.fillStyle = shape.fill
    context.fill(path)
    context.restore()
  }
}

export function createRollingHill(context: CanvasRenderingContext2D) {
  const drawFruit = shapePainter(context, {
    fill: '#fcc400',
    edge: 'bottom',
    aspect: .9765,
    harmonics: [[3, .00792, -.00296], [4, .00771, .00323], [5, .00341, .00240]],
    position: fruitPosition,
    size: fruitSize,
    rotation: fruitRotation,
    turns: -1,
  })
  const drawLeaf = shapePainter(context, {
    fill: '#03bf2d',
    edge: 'top',
    aspect: .6641,
    harmonics: [[3, -.00965, -.00165], [4, -.01264, -.00334], [5, -.00092, -.00171]],
    position: leafPosition,
    size: leafSize,
    rotation: leafRotation,
    turns: 1,
  })

  return (time: number) => {
    const phase = ((time % rollingHillDuration) * phaseRate + openingPhase) % phaseCount
    const progress = phase / phaseCount
    const angle = progress * 2 * Math.PI
    const crest = crestPosition(phase) - progress * hillLength

    context.save()
    context.scale(homeSceneSize.width / width, homeSceneSize.height / height)
    const { a: scaleX, d: scaleY, e: offsetX, f: offsetY } = context.getTransform()
    const { width: canvasWidth, height: canvasHeight } = context.canvas
    const left = -offsetX / scaleX
    const top = -offsetY / scaleY
    const right = (canvasWidth - offsetX) / scaleX
    const bottom = (canvasHeight - offsetY) / scaleY

    context.fillStyle = '#b5fe02'
    context.fillRect(left, top, right - left, bottom - top)
    drawHill(context, crest, { left, right, bottom })
    drawFruit(phase, angle)
    drawLeaf(phase, angle)
    context.restore()
  }
}
