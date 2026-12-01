export function progressMax(max: number) {
  return Number.isFinite(max) && max > 0 ? max : 100
}

export function progressValue(value: number | null, max: number) {
  return value === null || !Number.isFinite(value) ? null : Math.min(max, Math.max(0, value))
}

export function progress(value: number | null, max: number) {
  const maximum = progressMax(max)
  const current = progressValue(value, maximum)

  return {
    maximum,
    value: current,
    percent: current === null ? null : current / maximum * 100,
    state: current === null ? 'indeterminate' : current === maximum ? 'complete' : 'loading',
  }
}

export function circularProgress(input: number | null, max: number, size: number, strokeWidth: number) {
  const result = progress(input, max)
  const percent = result.percent ?? 30

  return {
    ...result,
    center: size / 2,
    radius: Math.max(0, (size - strokeWidth) / 2),
    indicatorDash: result.percent === null ? '30 70' : 100,
    indicatorOffset: result.percent === null ? 0 : 100 - percent,
  }
}

const turn = 2 * Math.PI
const minimumSweep = 0.1
const maximumSweep = 0.87
const cycleDuration = 6000
const spinInterval = cycleDuration / 4
const spinDuration = 500

function standardEasing(progress: number) {
  if (progress === 0 || progress === 1) return progress

  let low = 0
  let high = 1
  for (let step = 0; step < 16; step++) {
    const t = (low + high) / 2
    const x = 0.6 * (1 - t) ** 2 * t + t ** 3
    if (x < progress) low = t
    else high = t
  }
  const t = (low + high) / 2
  return t ** 2 * (3 - 2 * t)
}

export function circularWave(size: number, strokeWidth: number) {
  const center = size / 2
  const outerRadius = Math.max(0, (size - strokeWidth) / 2)
  const amplitude = Math.min(size * 1.6 / 48, outerRadius / 2)
  const radius = outerRadius - amplitude
  const waves = Math.max(1, Math.round(turn * radius / (size * 15 / 48 || 1)))
  const gap = Math.min(0.5, (strokeWidth + size * 4 / 48) / (turn * radius))

  function point(angle: number, distance: number) {
    return `${(center + Math.cos(angle) * distance).toFixed(2)} ${(center + Math.sin(angle) * distance).toFixed(2)}`
  }

  function arc(start: number, sweep: number) {
    if (sweep <= 0) return undefined
    const middle = start + turn * sweep / 2
    const end = start + turn * sweep
    return `M${point(start, radius)}A${radius} ${radius} 0 0 1 ${point(middle, radius)}A${radius} ${radius} 0 0 1 ${point(end, radius)}`
  }

  function wavyArc(start: number, sweep: number, phase: number) {
    const step = turn / (waves * 6)
    const endAngle = start + turn * sweep
    const waveRadius = (angle: number) => radius + amplitude * Math.cos((angle - start) * waves + phase)
    let path = `M${point(start, waveRadius(start))}`

    for (let angle = start; angle < endAngle; angle += step) {
      const end = Math.min(angle + step, endAngle)
      const halfStep = (end - angle) / 2
      const middle = angle + halfStep
      const controlRadius = 2 * waveRadius(middle) - (waveRadius(angle) + waveRadius(end)) * Math.cos(halfStep) / 2
      const offset = (waveRadius(angle) - waveRadius(end)) * Math.sin(halfStep) / 2
      const controlX = center + Math.cos(middle) * controlRadius - Math.sin(middle) * offset
      const controlY = center + Math.sin(middle) * controlRadius + Math.cos(middle) * offset
      path += `Q${controlX.toFixed(2)} ${controlY.toFixed(2)} ${point(end, waveRadius(end))}`
    }
    return path
  }

  function frame(percent: number | null, elapsed = 0) {
    if (!radius) return { track: undefined, indicator: undefined }
    let start = -turn / 4
    let sweep = (percent ?? 0) / 100

    if (percent === null) {
      const cycle = elapsed % cycleDuration
      const spin = Math.floor(cycle / spinInterval) + standardEasing(Math.min(cycle % spinInterval / spinDuration, 1))
      start += turn * (3 * cycle / cycleDuration + spin / 4)

      const halfCycle = cycleDuration / 2
      const growth = standardEasing(Math.min(cycle / halfCycle, 1))
      const retreat = standardEasing(Math.max((cycle - halfCycle) / halfCycle, 0))
      sweep = minimumSweep + (maximumSweep - minimumSweep) * (growth - retreat)
    }
    const phase = turn * (elapsed % 1000) / 1000
    return {
      track: sweep === 0 ? arc(start, 1) : arc(start + turn * (sweep + gap), 1 - sweep - 2 * gap),
      indicator: percent === null || hasCircularWave(percent)
        ? wavyArc(start, sweep, phase)
        : arc(start, sweep),
    }
  }

  return frame
}

export function hasCircularWave(percent: number | null) {
  return percent === null || (percent > 10 && percent < 95)
}
