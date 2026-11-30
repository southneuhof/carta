export type MotionKey = readonly [time: number, value: number]

export function periodicSpline<T>({ duration, knots, controls }: {
  duration: number
  knots: readonly number[]
  controls: readonly T[]
}) {
  if (knots.length < 5 || knots.length !== controls.length || knots[0] !== 0 || knots[knots.length - 1] >= duration) {
    throw new Error('A periodic spline needs at least five matching knots and controls in one cycle.')
  }

  return {
    start: knots[knots.length - 4] - duration,
    end: knots[4] + duration,
    knots: [
      ...knots.slice(-3).map(time => time - duration),
      ...knots,
      ...knots.slice(0, 4).map(time => time + duration),
    ],
    first: controls[controls.length - 2],
    last: controls[4],
    controls: [...controls.slice(-1), ...controls, ...controls.slice(0, 4)],
  }
}

export function splineTrack(
  [startTime, startValue]: MotionKey,
  [endTime, endValue]: MotionKey,
  knots: readonly number[],
  controls: readonly number[],
) {
  if (controls.length + 2 !== knots.length) throw new Error('A spline needs two more interior knots than control values.')
  if (![startTime, endTime, startValue, endValue, ...knots, ...controls].every(Number.isFinite)) {
    throw new Error('Spline times and values must be finite.')
  }
  if ([...knots, endTime].some((time, index) => time <= (index === 0 ? startTime : knots[index - 1]))) {
    throw new Error('Spline knot times must increase between the endpoints.')
  }

  const times = [startTime, startTime, startTime, startTime, ...knots, endTime, endTime, endTime, endTime]
  const values = [startValue, startValue, startValue, ...controls, endValue, endValue, endValue]
  const degree = 3
  const samples = [0, 0, 0, 0]

  return (time: number) => {
    if (time <= startTime) return startValue
    if (time >= endTime) return endValue

    let span = degree
    while (time >= times[span + 1]) span++
    const first = span - degree
    for (let point = 0; point <= degree; point++) samples[point] = values[first + point]

    for (let round = 1; round <= degree; round++) {
      for (let point = degree; point >= round; point--) {
        const knot = first + point
        const left = times[knot]
        const right = times[knot + degree + 1 - round]
        const amount = (time - left) / (right - left)
        samples[point] = samples[point - 1] + amount * (samples[point] - samples[point - 1])
      }
    }
    return samples[degree]
  }
}

export function motionTrack(keys: readonly [MotionKey, MotionKey, ...MotionKey[]]) {
  const spans = keys.slice(1).map(([time, value], index) => {
    const [previousTime, previousValue] = keys[index]
    const duration = time - previousTime
    if (!(duration > 0)) throw new Error('Motion key times must increase.')
    return { duration, slope: (value - previousValue) / duration }
  })
  const tangents = keys.map((_, index) => {
    const before = spans[index - 1]
    const after = spans[index]
    if (!before || !after || before.slope * after.slope <= 0) return 0

    const firstWeight = 2 * after.duration + before.duration
    const secondWeight = after.duration + 2 * before.duration
    return (firstWeight + secondWeight) / (firstWeight / before.slope + secondWeight / after.slope)
  })

  return (time: number) => {
    if (time <= keys[0][0]) return keys[0][1]

    for (let index = 0; index < spans.length; index++) {
      const [end, to] = keys[index + 1]
      if (time > end) continue

      const [start, from] = keys[index]
      if (from === to) return from
      const { duration } = spans[index]
      const amount = (time - start) / duration
      const squared = amount * amount
      const cubed = squared * amount
      return (2 * cubed - 3 * squared + 1) * from
        + (cubed - 2 * squared + amount) * duration * tangents[index]
        + (-2 * cubed + 3 * squared) * to
        + (cubed - squared) * duration * tangents[index + 1]
    }

    return keys[keys.length - 1][1]
  }
}
