import { expect, it } from 'vitest'
import * as icons from '../icons'

it('keeps icon paths in their declared coordinate space with a visible current-color paint', () => {
  for (const [name, icon] of Object.entries(icons)) {
    if (!('svg' in icon)) continue
    const [left, top, width, height] = icon.svg.viewBox.split(' ').map(Number)
    expect(width, name).toBeGreaterThan(0)
    expect(height, name).toBeGreaterThan(0)
    if (icon.svg.fill === 'none') {
      expect(icon.svg, name).toMatchObject({ stroke: 'currentColor', 'stroke-width': expect.any(Number) })
    } else {
      expect(icon.svg, name).toMatchObject({ fill: 'currentColor' })
    }

    const paths = 'path' in icon ? [icon.path] : Object.values(icon.paths)
    for (const { d } of paths) {
      const move = /^[Mm]\s*(-?\d+(?:\.\d+)?)[ ,]*(-?\d+(?:\.\d+)?)/.exec(d)
      expect(move, name).not.toBeNull()
      const x = Number(move?.[1])
      const y = Number(move?.[2])
      expect(x, name).toBeGreaterThanOrEqual(left)
      expect(x, name).toBeLessThanOrEqual(left + width)
      expect(y, name).toBeGreaterThanOrEqual(top)
      expect(y, name).toBeLessThanOrEqual(top + height)
    }
  }
})

it('uses white checkbox reveal strokes whose normalized dash can hide a whole path', () => {
  for (const mask of [icons.checkboxCheckMask, icons.checkboxDashMask]) {
    expect(mask.fill).toBe('none')
    expect(mask.stroke).toBe('white')
    const [dash, gap] = mask['stroke-dasharray'].split(' ').map(Number)
    expect(dash).toBeGreaterThanOrEqual(mask.pathLength)
    expect(gap).toBeGreaterThanOrEqual(mask.pathLength)
  }
})

it('joins consecutive wave tiles at their horizontal boundaries', () => {
  const { pattern, path } = icons.linearWave
  const start = /^M(\d+) (\d+)/.exec(path.d)
  const end = /(\d+) (\d+)$/.exec(path.d)
  expect(Number(start?.[1])).toBe(0)
  expect(Number(end?.[1])).toBe(pattern.width)
  expect(Number(start?.[2])).toBe(pattern.height / 2)
  expect(Number(end?.[2])).toBe(pattern.height / 2)
  expect(path).toMatchObject({ fill: 'none', stroke: 'currentColor' })
})
