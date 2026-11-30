import { expect, it } from 'vitest'
import { cn, progressMax, progressValue } from '../index'

it('merges conflicting Tailwind classes while retaining independent modifiers and custom classes', () => {
  expect(cn(
    'm3-label-large px-2 bg-primary hover:bg-primary',
    ['px-4', false, [null, 'hover:bg-error']],
    { 'bg-error': true, 'font-bold': false },
    undefined,
  )).toBe('m3-label-large px-4 hover:bg-error bg-error')
})

it('preserves indeterminate progress and clamps finite values to the normalized range', () => {
  expect(progressMax(48)).toBe(48)
  expect(progressMax(0)).toBe(100)
  expect(progressMax(Infinity)).toBe(100)
  expect(progressMax(-5)).toBe(100)
  expect(progressValue(null, 48)).toBeNull()
  expect(progressValue(NaN, 48)).toBeNull()
  expect(progressValue(12.5, 48)).toBe(12.5)
  expect(progressValue(-3, 48)).toBe(0)
  expect(progressValue(58, 48)).toBe(48)
})
