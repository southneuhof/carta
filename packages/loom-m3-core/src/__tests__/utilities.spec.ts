import { expect, it } from 'vitest'
import { cn as tailwindCn, twCn } from '@southneuhof/loom-m3-core/tailwind'
import { cn, progressMax, progressValue } from '../index'

it('joins nested classes in order and preserves conflicting utilities', () => {
  expect(cn('px-2', [7, false, [null, 'px-4']], { active: true, hidden: false }, undefined))
    .toBe('px-2 7 px-4 active')
})

it('merges conflicting Tailwind classes while retaining independent modifiers and custom classes', () => {
  expect(tailwindCn(
    'm3-label-large px-2 bg-primary hover:bg-primary',
    ['px-4', false, [null, 'hover:bg-error']],
    { 'bg-error': true, 'font-bold': false },
    undefined,
  )).toBe('m3-label-large px-4 hover:bg-error bg-error')
  expect(twCn('p-2', 'p-4')).toBe('p-4')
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
