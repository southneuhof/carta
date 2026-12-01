import { splineTrack } from './motion-track'

export type Point = readonly [number, number]
export type Outline = readonly Point[]

function curvePoints(points: Outline): Outline {
  if (points.length < 3) return []

  const lengths = points.map(([x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length]
    return Math.hypot(nextX - x, nextY - y)
  })

  const curve = [points[0]]
  for (let index = 0; index < points.length; index++) {
    const previous = (index + points.length - 1) % points.length
    const next = (index + 1) % points.length
    const after = (index + 2) % points.length
    const length = lengths[index]
    if (length === 0) continue

    const [previousX, previousY] = points[previous]
    const [x, y] = points[index]
    const [nextX, nextY] = points[next]
    const [afterX, afterY] = points[after]
    const exit = length / (3 * (lengths[previous] + length))
    const enter = length / (3 * (length + lengths[next]))

    curve.push(
      [x + (nextX - previousX) * exit, y + (nextY - previousY) * exit],
      [nextX - (afterX - x) * enter, nextY - (afterY - y) * enter],
      points[next],
    )
  }
  return curve
}

function curvePath(points: Outline) {
  const path = new Path2D()
  if (!points.length) return path
  path.moveTo(...points[0])
  for (let index = 1; index < points.length; index += 3) {
    path.bezierCurveTo(...points[index], ...points[index + 1], ...points[index + 2])
  }
  path.closePath()
  return path
}

export function outlinePath(points: Outline): Path2D {
  return curvePath(curvePoints(points))
}

export function outlineMorph(from: Outline, to: Outline): (progress: number) => Outline {
  if (from.length !== to.length) throw new Error('A morph needs corresponding outline points.')

  const offsets = to.map(([x, y], index): Point => [x - from[index][0], y - from[index][1]])
  return progress => from.map(([x, y], index): Point => [
    x + offsets[index][0] * progress,
    y + offsets[index][1] * progress,
  ])
}

export interface OutlineSpline {
  start: number
  end: number
  knots: readonly number[]
  first: Outline
  last: Outline
  controls: readonly Outline[]
}

export function outlineTrack({ start, end, knots, first, last, controls }: OutlineSpline) {
  const resting = outlinePath(last)
  const track = (index: number, axis: 0 | 1) => splineTrack(
    [start, first[index][axis]], [end, last[index][axis]], knots,
    controls.map(pose => pose[index][axis]),
  )
  const points = first.map((_, index) => [track(index, 0), track(index, 1)])

  return (time: number): Path2D => {
    if (time >= end) return resting
    return outlinePath(points.map(([x, y]): Point => [x(time), y(time)]))
  }
}

function bounds(points: Outline) {
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity
  for (const [x, y] of points) {
    left = Math.min(left, x)
    top = Math.min(top, y)
    right = Math.max(right, x)
    bottom = Math.max(bottom, y)
  }
  return { left, top, width: right - left, height: bottom - top }
}

export function outlineLanding(from: Outline, to: Outline, project: (point: Point) => Point) {
  const start = curvePoints(from).map(project)
  const rest = curvePoints(to)
  const startBounds = bounds(start)
  const restBounds = bounds(rest)
  if (Math.min(startBounds.width, startBounds.height, restBounds.width, restBounds.height) <= 0) {
    throw new Error('A landing needs outlines with positive width and height.')
  }
  const mix = outlineMorph(start, rest)
  const first = curvePath(start)
  const last = curvePath(rest)

  const fit = (progress: number): Outline => {
    const curve = mix(progress)
    const frame = bounds(curve)
    const left = startBounds.left + (restBounds.left - startBounds.left) * progress
    const top = startBounds.top + (restBounds.top - startBounds.top) * progress
    const width = startBounds.width + (restBounds.width - startBounds.width) * progress
    const height = startBounds.height + (restBounds.height - startBounds.height) * progress
    return curve.map(([x, y]): Point => [
      left + (x - frame.left) * width / frame.width,
      top + (y - frame.top) * height / frame.height,
    ])
  }

  return (progress: number) => {
    if (progress === 0) return first
    if (progress === 1) return last
    return curvePath(fit(progress))
  }
}

interface Ball {
  x: number
  y: number
  radius: number
}

interface Crossing {
  x: number
  y: number
  neighbors: Crossing[]
  visited: boolean
}

function ballGroups(balls: readonly Ball[], smoothness: number) {
  const groups: Ball[][] = []
  for (const ball of balls) {
    const connected: Ball[] = [ball]
    for (let index = groups.length - 1; index >= 0; index--) {
      const group = groups[index]
      if (group.some(other => Math.hypot(ball.x - other.x, ball.y - other.y) < ball.radius + other.radius + 2 * smoothness)) {
        connected.push(...group)
        groups.splice(index, 1)
      }
    }
    groups.push(connected)
  }
  return groups
}

function mergedPath(path: Path2D, balls: Ball[], smoothness: number) {
  const left = Math.min(...balls.map(ball => ball.x - ball.radius)) - smoothness
  const right = Math.max(...balls.map(ball => ball.x + ball.radius)) + smoothness
  const top = Math.min(...balls.map(ball => ball.y - ball.radius)) - smoothness
  const bottom = Math.max(...balls.map(ball => ball.y + ball.radius)) + smoothness
  const step = Math.max(
    Math.min(...balls.map(ball => ball.radius)) / 24,
    Math.max(right - left, bottom - top) / 120,
  )
  const columns = Math.ceil((right - left) / step) + 2
  const rows = Math.ceil((bottom - top) / step) + 2
  const originX = left - step
  const originY = top - step
  const stride = columns + 1

  const fieldValue = (x: number, y: number) => {
    let influence = 0
    let closestDistance = Infinity
    for (const ball of balls) {
      const distance = Math.hypot(x - ball.x, y - ball.y) - ball.radius
      closestDistance = Math.min(closestDistance, distance)
      const weight = Math.max(0, 1 - distance / smoothness)
      influence += weight * weight
    }
    return influence === 0 ? closestDistance : smoothness * (1 - Math.sqrt(influence))
  }

  const field = Float64Array.from({ length: stride * (rows + 1) }, (_, index) =>
    fieldValue(originX + (index % stride) * step, originY + Math.floor(index / stride) * step))
  const crossings = new Map<number, Crossing>()

  const crossing = (key: number, row: number, column: number, a: number, b: number, vertical: boolean) => {
    let point = crossings.get(key)
    if (!point) {
      const offset = a / (a - b)
      point = {
        x: originX + (column + (vertical ? 0 : offset)) * step,
        y: originY + (row + (vertical ? offset : 0)) * step,
        neighbors: [],
        visited: false,
      }
      crossings.set(key, point)
    }
    return point
  }

  const connect = (first: Crossing, second: Crossing) => {
    first.neighbors.push(second)
    second.neighbors.push(first)
  }

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const cell = row * stride + column
      const a = field[cell]
      const b = field[cell + 1]
      const c = field[cell + stride + 1]
      const d = field[cell + stride]
      const inside = a < 0
      if ((b < 0) === inside && (c < 0) === inside && (d < 0) === inside) continue

      const points: Crossing[] = []
      if ((b < 0) !== inside) points.push(crossing(cell * 2, row, column, a, b, false))
      if ((c < 0) !== (b < 0)) points.push(crossing((cell + 1) * 2 + 1, row, column + 1, b, c, true))
      if ((d < 0) !== (c < 0)) points.push(crossing((cell + stride) * 2, row + 1, column, d, c, false))
      if ((d < 0) !== inside) points.push(crossing(cell * 2 + 1, row, column, a, d, true))

      if (points.length === 2) {
        connect(points[0], points[1])
      } else if ((fieldValue(originX + (column + .5) * step, originY + (row + .5) * step) < 0) === inside) {
        connect(points[0], points[1])
        connect(points[2], points[3])
      } else {
        connect(points[0], points[3])
        connect(points[1], points[2])
      }
    }
  }

  for (const start of crossings.values()) {
    if (start.visited) continue
    path.moveTo(start.x, start.y)
    let point: Crossing | undefined = start

    while (point) {
      path.lineTo(point.x, point.y)
      point.visited = true
      point = point.neighbors.find(neighbor => !neighbor.visited)
    }
    path.closePath()
  }
}

export function drawMetaballs(
  context: CanvasRenderingContext2D,
  balls: readonly Ball[],
  color: string,
  smoothness: number,
): void {
  const visible = balls.filter(ball => ball.radius > 0)
  if (visible.length === 0) return

  const path = new Path2D()
  const groups = smoothness > 0 ? ballGroups(visible, smoothness) : visible.map(ball => [ball])
  for (const group of groups) {
    if (group.length > 1) {
      mergedPath(path, group, smoothness)
    } else {
      const [ball] = group
      path.moveTo(ball.x + ball.radius, ball.y)
      path.arc(ball.x, ball.y, ball.radius, 0, 2 * Math.PI)
    }
  }

  context.save()
  context.fillStyle = color
  context.fill(path, smoothness > 0 ? 'evenodd' : 'nonzero')
  context.restore()
}
