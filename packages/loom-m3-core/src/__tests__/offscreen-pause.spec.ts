import { afterEach, expect, it, vi } from 'vitest'
import { bindOffscreenPause } from '../dom/offscreen-pause'

type VisibilityEntry = Pick<IntersectionObserverEntry, 'target' | 'isIntersecting'>

class VisibilityObserver {
  static instances: VisibilityObserver[] = []
  observe = vi.fn()
  unobserve = vi.fn()

  constructor(private notify: (entries: VisibilityEntry[]) => void) {
    VisibilityObserver.instances.push(this)
  }

  deliver(target: Element, isIntersecting: boolean) {
    this.notify([{ target, isIntersecting }])
  }
}

afterEach(() => {
  document.body.replaceChildren()
  VisibilityObserver.instances = []
  vi.unstubAllGlobals()
})

it('shares observations in a document and isolates observations from a second window', () => {
  vi.stubGlobal('IntersectionObserver', VisibilityObserver)
  const first = document.createElement('div')
  const second = document.createElement('div')
  const frame = document.createElement('iframe')
  document.body.append(first, second, frame)
  const frameDocument = frame.contentDocument
  if (!frameDocument?.defaultView) throw new Error('Expected a document with its own window')
  Object.defineProperty(frameDocument.defaultView, 'IntersectionObserver', { value: VisibilityObserver })
  const third = frameDocument.createElement('div')
  frameDocument.body.append(third)

  expect(VisibilityObserver.instances).toHaveLength(0)
  const releaseFirst = bindOffscreenPause(first)
  const releaseSecond = bindOffscreenPause(second)
  const releaseThird = bindOffscreenPause(third)
  try {
    expect(VisibilityObserver.instances).toHaveLength(2)
    const [observer, frameObserver] = VisibilityObserver.instances
    observer.deliver(first, false)
    observer.deliver(second, false)
    frameObserver.deliver(third, false)
    expect([first, second, third].every(element => element.hasAttribute('data-offscreen'))).toBe(true)
    observer.deliver(first, true)
    expect(first.hasAttribute('data-offscreen')).toBe(false)
    expect(second.hasAttribute('data-offscreen')).toBe(true)
    releaseSecond()
    releaseSecond()
    expect(observer.unobserve).toHaveBeenCalledExactlyOnceWith(second)
    observer.deliver(second, false)
    expect(second.hasAttribute('data-offscreen')).toBe(false)
    expect(third.hasAttribute('data-offscreen')).toBe(true)
  } finally {
    releaseFirst()
    releaseSecond()
    releaseThird()
  }
})

it('keeps the observation until the last binding is released', () => {
  const frame = document.createElement('iframe')
  document.body.append(frame)
  const frameDocument = frame.contentDocument
  if (!frameDocument?.defaultView) throw new Error('Expected a document with its own window')
  Object.defineProperty(frameDocument.defaultView, 'IntersectionObserver', { value: VisibilityObserver })
  const indicator = frameDocument.createElement('div')
  frameDocument.body.append(indicator)

  const releaseFirst = bindOffscreenPause(indicator)
  const releaseSecond = bindOffscreenPause(indicator)
  const [observer] = VisibilityObserver.instances
  expect(observer.observe).toHaveBeenCalledExactlyOnceWith(indicator)
  releaseFirst()
  observer.deliver(indicator, false)
  expect(indicator.hasAttribute('data-offscreen')).toBe(true)
  expect(observer.unobserve).not.toHaveBeenCalled()
  releaseSecond()
  expect(observer.unobserve).toHaveBeenCalledExactlyOnceWith(indicator)
  expect(indicator.hasAttribute('data-offscreen')).toBe(false)
})

it('leaves the indicator visible when its window provides no observer', () => {
  vi.stubGlobal('IntersectionObserver', undefined)
  const indicator = document.createElement('div')
  bindOffscreenPause(indicator)()
  expect(indicator.hasAttribute('data-offscreen')).toBe(false)
})
