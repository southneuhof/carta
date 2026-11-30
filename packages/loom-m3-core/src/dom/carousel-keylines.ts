interface Span {
  start: number
  width: number
}

interface KeylineState {
  first: number
  spans: Span[]
}

export interface CarouselKeylines {
  width: number
  frameWidth: number
  cellWidth: number
  leadingInset: number
  states: KeylineState[]
}

type KeylineLayout = 'multi-browse' | 'hero' | 'center-aligned-hero'

const inset = 16
const gap = 8

export function measureCarouselKeylines(layout: KeylineLayout, width: number, count: number): CarouselKeylines {
  const available = Math.max(1, width - inset * 2)
  const small = Math.min(56, Math.max(40, Math.round(available * 0.14)))
  const medium = Math.min(160, Math.max(56, Math.round(available * 0.27)))
  const centered = layout === 'center-aligned-hero'
  const browse = layout === 'multi-browse'
  const previews = (browse || centered) && count >= 3 && available >= 160 ? [browse ? medium : small, small]
    : count >= 2 && available >= 96 ? [small] : []
  const previewWidth = previews.reduce((total, size) => total + size + gap, 0)
  const remaining = available - previewWidth
  const largeCount = centered ? 1 : Math.min(
    Math.max(1, count - previews.length),
    Math.max(1, Math.floor((remaining + gap) / (browse ? 216 : 336))),
  )
  const frameWidth = (remaining - (largeCount - 1) * gap) / largeCount
  const cellWidth = Math.min(width, Math.max(1, Math.round(frameWidth + gap)))
  const leadingInset = centered ? (width - cellWidth) / 2 : 0

  const states = Array.from({ length: Math.max(0, count - largeCount + 1) }, (_, index) => {
    let first = index
    let sizes = [frameWidth]

    if (centered) {
      const leadingCount = Math.min(index, Math.max(previews.length === 2 ? 1 : 0, previews.length - (count - index - 1)))
      first -= leadingCount
      sizes = [...previews.slice(0, leadingCount), frameWidth, ...previews.slice(leadingCount)]
    } else {
      const trailingCount = Math.min(previews.length, count - index - largeCount)
      const leading = previews.slice(trailingCount).reverse()
      first = index - leading.length
      sizes = [...leading, ...Array<number>(largeCount).fill(frameWidth), ...previews.slice(0, trailingCount)]
    }

    let start = (width - available) / 2
    const spans = sizes.map(size => {
      const span = { start, width: size }
      start += size + gap
      return span
    })
    return { first, spans }
  })

  return { width, frameWidth, cellWidth, leadingInset, states }
}

export function carouselSpan(state: KeylineState, index: number, width: number): Span {
  return state.spans[index - state.first] ?? { start: index < state.first ? 0 : width, width: 0 }
}
