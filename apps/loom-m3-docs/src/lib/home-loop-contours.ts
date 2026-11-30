export interface ContourTransition {
  color: number
  from: number[]
  to: number[]
  motifs?: ClippedMotif[]
}

export interface ClippedMotif {
  frame: number
  plateFrom: number
  plateTo: number
  motifFrom: number[]
  motifTo: number[]
  color: number
  samples: number[][][]
}

interface Contour {
  color: number
  points: number[]
  left: number
  right: number
  top: number
  bottom: number
  area: number
  index: number
}

interface PaintLayer {
  transition: ContourTransition
  first?: Contour
  second?: Contour
  area: number
}

function measure([color, ...points]: number[], index: number): Contour {
  let left = points[0]
  let right = left
  let top = points[1]
  let bottom = top
  let twiceArea = 0

  for (let point = 0; point < points.length; point += 2) {
    const x = points[point]
    const y = points[point + 1]
    const next = (point + 2) % points.length
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
    twiceArea += x * points[next + 1] - y * points[next]
  }

  return { color, points, left, right, top, bottom, area: Math.abs(twiceArea) / 2, index }
}

function intersectionArea(first: Contour, second: Contour) {
  const width = Math.max(0, Math.min(first.right, second.right) - Math.max(first.left, second.left))
  const height = Math.max(0, Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top))
  return width * height
}

function boundsArea(contour: Contour) {
  return (contour.right - contour.left) * (contour.bottom - contour.top)
}

function overlap(first: Contour, second: Contour) {
  const intersection = intersectionArea(first, second)
  return intersection / (boundsArea(first) + boundsArea(second) - intersection)
}

function nestedOrder(first: Contour | undefined, second: Contour | undefined) {
  if (!first || !second || first.color === second.color) return 0
  const intersection = intersectionArea(first, second)
  return intersection >= Math.min(boundsArea(first), boundsArea(second)) * 0.9 ? first.index - second.index : 0
}

function collapse(contour: Contour) {
  const x = (contour.left + contour.right) / 2
  const y = (contour.top + contour.bottom) / 2
  return contour.points.map((_, index) => index % 2 === 0 ? x : y)
}

function wrap(value: number) {
  return value - Math.floor(value)
}

function parameterize(points: number[]) {
  const distances = [0]
  let perimeter = 0
  for (let point = 0; point < points.length; point += 2) {
    const next = (point + 2) % points.length
    perimeter += Math.hypot(points[next] - points[point], points[next + 1] - points[point + 1])
    distances.push(perimeter)
  }
  const stops = distances.map(distance => distance / perimeter)

  return {
    stops: stops.slice(0, -1),
    pointAt(fraction: number) {
      let lower = 0
      let upper = stops.length - 1
      while (upper - lower > 1) {
        const middle = (lower + upper) >>> 1
        if (stops[middle] <= fraction) lower = middle
        else upper = middle
      }
      const start = lower * 2
      const end = (start + 2) % points.length
      const progress = (fraction - stops[lower]) / (stops[upper] - stops[lower])
      return [
        points[start] + (points[end] - points[start]) * progress,
        points[start + 1] + (points[end + 1] - points[start + 1]) * progress,
      ]
    },
  }
}

function align(first: ReturnType<typeof parameterize>, second: ReturnType<typeof parameterize>) {
  const sampleCount = 32
  const from = Array.from({ length: sampleCount }, (_, index) => first.pointAt(index / sampleCount))
  const to = Array.from({ length: sampleCount }, (_, index) => second.pointAt(index / sampleCount))
  const costs = from.map((_, shift) => {
    let cost = 0
    for (let index = 0; index < sampleCount; index++) {
      const [fromX, fromY] = from[index]
      const [toX, toY] = to[(index + shift) % sampleCount]
      cost += (fromX - toX) ** 2 + (fromY - toY) ** 2
    }
    return cost
  })
  const best = costs.indexOf(Math.min(...costs))
  const left = costs[(best + sampleCount - 1) % sampleCount]
  const right = costs[(best + 1) % sampleCount]
  const curvature = left + right - 2 * costs[best]
  const correction = curvature > 0 ? (left - right) / (2 * curvature) : 0
  return wrap((best + correction) / sampleCount)
}

function pair(first: Contour, second: Contour): ContourTransition {
  const from = parameterize(first.points)
  const to = parameterize(second.points)
  const phase = align(from, to)
  const stops = [...from.stops, ...to.stops.map(stop => wrap(stop - phase))].sort((a, b) => a - b)
  const fromPoints: number[] = []
  const toPoints: number[] = []

  for (const stop of stops) {
    fromPoints.push(...from.pointAt(stop))
    toPoints.push(...to.pointAt(wrap(stop + phase)))
  }

  return { color: first.color, from: fromPoints, to: toPoints }
}

export function prepareContourTransition(current: number[][], next: number[][], clipped: ClippedMotif[]): ContourTransition[] {
  const currentContours = current.map(measure)
  const nextContours = next.map(measure)
  const groupedFrom = new Set(clipped.flatMap(motif => motif.motifFrom))
  const groupedTo = new Set(clipped.flatMap(motif => motif.motifTo))
  const from = currentContours.filter(contour => contour.area > 0 && !groupedFrom.has(contour.index))
  const to = nextContours.filter(contour => contour.area > 0 && !groupedTo.has(contour.index))
  const candidates = from.flatMap(first => to
    .filter(second => first.color === second.color)
    .map(second => ({ first, second, score: overlap(first, second) }))
    .filter(candidate => candidate.score > 0))
    .sort((a, b) => b.score - a.score)
  const destinations = new Map<Contour, Contour>()
  const matched = new Set<Contour>()
  const motifsByPlate = new Map<number, ClippedMotif[]>()

  for (const motif of clipped) {
    const first = currentContours[motif.plateFrom]
    const second = nextContours[motif.plateTo]
    destinations.set(first, second)
    matched.add(second)
    const group = motifsByPlate.get(first.index)
    if (group) group.push(motif)
    else motifsByPlate.set(first.index, [motif])
  }

  for (const { first, second } of candidates) {
    if (destinations.has(first) || matched.has(second)) continue
    destinations.set(first, second)
    matched.add(second)
  }

  const layers: PaintLayer[] = from.map(first => {
    const second = destinations.get(first)
    if (second) {
      const transition = pair(first, second)
      const motifs = motifsByPlate.get(first.index)
      if (motifs) transition.motifs = motifs
      return { transition, first, second, area: Math.max(first.area, second.area) }
    }
    return { transition: { color: first.color, from: first.points, to: collapse(first) }, first, area: first.area }
  })

  for (const second of to) {
    if (matched.has(second)) continue
    layers.push({ transition: { color: second.color, from: collapse(second), to: second.points }, second, area: second.area })
  }

  return layers
    .sort((a, b) => nestedOrder(a.second, b.second) || nestedOrder(a.first, b.first) || b.area - a.area)
    .map(({ transition }) => transition)
}
