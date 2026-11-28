import { describe, expect, it } from 'vitest'
import { cn } from '@southneuhof/loom-m3'

describe('cn', () => {
  it('collects enabled classes in order from nested input', () => {
    expect(cn('block', ['items-center', [2, { 'font-medium': true, hidden: false }]]))
      .toBe('block items-center 2 font-medium')
  })

  it('omits empty input and standalone flags', () => {
    expect(cn(false, null, undefined, 0, '', true, { block: null, hidden: undefined }))
      .toBe('')
  })

  it('keeps the last class in each conflicting Tailwind group', () => {
    expect(cn('px-4 rounded-full', 'px-6 rounded-sm')).toBe('px-6 rounded-sm')
  })
})
