import { describe, expect, it } from 'vitest'
import { resolveSliderGeometry, sliderThumbLabel } from '../math/slider'

describe('slider geometry', () => {
  it('starts at a nonzero minimum with either an omitted value or an empty model', () => {
    for (const values of [undefined, []]) {
      const slider = resolveSliderGeometry({ min: 40, max: 60, values, showStops: true })
      expect(slider.values).toEqual([40])
      expect(slider.thumbPercents).toEqual([0])
      expect(slider.activeSize).toBe(0)
      expect(slider.isStopActive(40)).toBe(true)
      expect(slider.isStopActive(41)).toBe(false)
    }
  })

  it('clamps each thumb in model order and uses the outer bounds for the range', () => {
    const slider = resolveSliderGeometry({ min: 10, max: 30, values: [25, 0, 35, 20], centered: true })
    expect(slider.centeredTrack).toBe(false)
    expect(slider.values).toEqual([25, 10, 30, 20])
    expect(slider.thumbPercents).toEqual([75, 0, 100, 50])
    expect(slider.activeStart).toBe(0)
    expect(slider.activeSize).toBe(100)

    const inner = resolveSliderGeometry({ min: 10, max: 30, values: [25, 15] })
    expect(inner.activeStart).toBe(25)
    expect(inner.activeSize).toBe(50)
    expect(inner.isStopActive(15)).toBe(true)
    expect(inner.isStopActive(26)).toBe(false)
  })

  it.each([
    { value: 20, start: 25, active: [20, 30] },
    { value: 30, start: 50, active: [30] },
    { value: 40, start: 50, active: [30, 40] },
  ])('extends the centered fill from the midpoint to $value', ({ value, start, active }) => {
    const slider = resolveSliderGeometry({ min: 10, max: 50, step: 10, values: [value], centered: true, showStops: true })
    expect(slider.centeredTrack).toBe(true)
    expect(slider.activeStart).toBe(start)
    expect(slider.activeSize).toBe(value === 30 ? 0 : 25)
    expect(slider.stops.filter(stop => slider.isStopActive(stop.value)).map(stop => stop.value)).toEqual(active)
  })

  it('includes both endpoints at the 25-interval limit and omits denser stops', () => {
    const boundary = resolveSliderGeometry({ min: 10, max: 60, step: 2, showStops: true })
    expect(boundary.stops).toHaveLength(26)
    expect(boundary.stops[0]).toEqual({ value: 10, position: 0 })
    expect(boundary.stops[10]).toEqual({ value: 30, position: 0.4 })
    expect(boundary.stops.at(-1)).toEqual({ value: 60, position: 1 })
    expect(resolveSliderGeometry({ min: 10, max: 62, step: 2, showStops: true }).stops).toEqual([])
  })

  it('positions uneven stops by their actual interval and handles zero-width ranges', () => {
    const uneven = resolveSliderGeometry({ min: 10, max: 20, step: 3, showStops: true })
    expect(uneven.stops.at(-1)).toEqual({ value: 19, position: expect.closeTo(0.9) })

    const fixed = resolveSliderGeometry({ min: 10, max: 10, values: [12], showStops: true })
    expect(fixed.stops).toEqual([])
    expect(fixed.thumbPercents).toEqual([0])
    expect(fixed.activeSize).toBe(0)
  })

  it('adds a one-based label suffix only when there is more than one thumb', () => {
    expect(sliderThumbLabel('Level', 2, 1)).toBe('Level 2')
    expect(sliderThumbLabel('Level', 1, 0)).toBe('Level')
    expect(sliderThumbLabel(undefined, 2, 1)).toBeUndefined()
  })
})
