import { afterEach } from 'vitest'
import type {} from 'vitest/jsdom'

globalThis.localStorage = jsdom.window.localStorage
globalThis.sessionStorage = jsdom.window.sessionStorage

if (!Element.prototype.getAnimations) {
  Object.defineProperty(Element.prototype, 'getAnimations', { configurable: true, value: () => [] })
}

afterEach(() => {
  globalThis.localStorage.clear()
  globalThis.sessionStorage.clear()
})
