interface SliderGeometryOptions {
  min: number
  max: number
  step?: number
  values?: readonly number[]
  centered?: boolean
  showStops?: boolean
}

export function resolveSliderGeometry({ min, max, step = 1, values: input, centered, showStops }: SliderGeometryOptions) {
  const values = input?.length
    ? input.map(value => Number.isNaN(value) ? min : Math.max(min, Math.min(max, value)))
    : [min]
  const centeredTrack = Boolean(centered && values.length === 1)
  const center = (min + max) / 2
  let start = values.length > 1 ? Math.min(...values) : min
  let end = Math.max(...values)
  if (centeredTrack) {
    start = Math.min(center, end)
    end = Math.max(center, end)
  }

  const span = max - min
  const percent = (value: number) => span > 0 ? (value - min) / span * 100 : 0
  const intervals = span / step
  const stops = showStops && intervals > 0 && intervals <= 25
    ? Array.from({ length: Math.floor(intervals + 1e-10) + 1 }, (_, index) => ({
        value: Math.min(max, min + index * step),
        position: Math.min(1, index / intervals),
      }))
    : []

  const activeStart = percent(start)
  return {
    values,
    centeredTrack,
    stops,
    activeStart,
    activeSize: percent(end) - activeStart,
    thumbPercents: values.map(percent),
    isStopActive: (value: number) => value >= start && value <= end,
  }
}

export function sliderThumbLabel(label: string | undefined, thumbCount: number, index: number) {
  return label && thumbCount > 1 ? `${label} ${index + 1}` : label
}
