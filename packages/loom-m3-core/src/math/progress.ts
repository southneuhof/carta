export function progressMax(max: number) {
  return Number.isFinite(max) && max > 0 ? max : 100
}

export function progressValue(value: number | null, max: number) {
  return value === null || !Number.isFinite(value) ? null : Math.min(max, Math.max(0, value))
}
