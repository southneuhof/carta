import { bindCircularProgress } from '@southneuhof/loom-m3-core/dom/circular-progress'
import { bindOffscreenPause } from '@southneuhof/loom-m3-core/dom/offscreen-pause'
import { linearWave } from '@southneuhof/loom-m3-core/icons'
import { circularProgress, circularWave, progress } from '@southneuhof/loom-m3-core/math/progress'
import { boolAttr, defineElement, LoomElement, nextId, numAttr, reflectBool, reflectStr, setAttributes, slotPart } from '../internal/dom.js'

const svgNamespace = 'http://www.w3.org/2000/svg'

abstract class LoomProgressElement extends LoomElement {
  static override observedAttributes = ['value', 'max', 'wavy', 'aria-label']

  get value() { return numAttr(this, 'value') ?? null }
  set value(value: number | null) { reflectStr(this, 'value', value) }
  get max() { return numAttr(this, 'max') ?? 100 }
  set max(value: number) { reflectStr(this, 'max', value) }
  get wavy() { return boolAttr(this, 'wavy') }
  set wavy(value: boolean) { reflectBool(this, 'wavy', value) }

  protected syncProgress(root: Element, geometry: ReturnType<typeof progress>, signal: AbortSignal) {
    setAttributes(root, {
      role: 'progressbar',
      'aria-valuemin': 0,
      'aria-valuemax': geometry.maximum,
      'aria-valuenow': geometry.value,
      'data-state': geometry.state,
      'data-wavy': this.wavy ? '' : undefined,
    })
    signal.addEventListener('abort', bindOffscreenPause(root), { once: true })
  }
}

export class LoomCircularProgressElement extends LoomProgressElement {
  static override observedAttributes = [...LoomProgressElement.observedAttributes, 'size', 'stroke-width']
  #svg = this.ownerDocument.createElementNS(svgNamespace, 'svg')
  #stopWave?: () => void

  get size() { return Math.max(0, numAttr(this, 'size') ?? 48) }
  set size(value: number) { reflectStr(this, 'size', value) }
  get strokeWidth() { return Math.max(0, numAttr(this, 'stroke-width') ?? 4) }
  set strokeWidth(value: number) { reflectStr(this, 'stroke-width', value) }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.#stopWave?.()
    this.#stopWave = undefined
  }

  protected setup() {
    setAttributes(this.#svg, { 'data-slot': 'circular-progress', fill: 'none' })
    this.replaceChildren(this.#svg)
  }

  protected sync(signal: AbortSignal) {
    const { ownerDocument: doc, size, strokeWidth } = this
    const geometry = circularProgress(this.value, this.max, size, strokeWidth)
    this.syncProgress(this.#svg, geometry, signal)
    setAttributes(this.#svg, {
      'aria-label': this.ariaLabel ?? 'Progress',
      width: size, height: size, viewBox: `0 0 ${size} ${size}`, 'stroke-width': strokeWidth,
    })
    if (this.wavy) {
      if (this.#stopWave) return
      const ring = doc.createElementNS(svgNamespace, 'g')
      const track = doc.createElementNS(svgNamespace, 'path')
      const indicator = doc.createElementNS(svgNamespace, 'path')
      const wave = circularWave(size, strokeWidth)(geometry.percent)
      setAttributes(ring, { 'data-slot': 'circular-progress-wave-ring', 'aria-hidden': true })
      setAttributes(track, { 'data-slot': 'circular-progress-track', d: wave.track })
      setAttributes(indicator, { 'data-slot': 'circular-progress-indicator', d: wave.indicator })
      ring.append(track, indicator)
      this.#svg.replaceChildren(ring)
      const view = doc.defaultView
      if (view?.IntersectionObserver && typeof view.matchMedia === 'function') {
        this.#stopWave = bindCircularProgress(this.#svg)
      }
    } else {
      this.#stopWave?.()
      this.#stopWave = undefined
      const track = doc.createElementNS(svgNamespace, 'circle')
      const dimensions = { cx: geometry.center, cy: geometry.center, r: geometry.radius }
      setAttributes(track, { 'data-slot': 'circular-progress-track', ...dimensions })
      this.#svg.replaceChildren(track)
      if (geometry.value !== 0) {
        const indicator = doc.createElementNS(svgNamespace, 'circle')
        setAttributes(indicator, {
          'data-slot': 'circular-progress-indicator', ...dimensions, pathLength: 100,
          'stroke-dasharray': geometry.indicatorDash, 'stroke-dashoffset': geometry.indicatorOffset,
        })
        this.#svg.append(indicator)
      }
    }
  }
}

export class LoomLinearProgressElement extends LoomProgressElement {
  #indicator = slotPart(this.ownerDocument, 'span', 'linear-progress-indicator', [])
  #stop = slotPart(this.ownerDocument, 'span', 'linear-progress-stop', [])
  #wave?: SVGSVGElement

  protected setup() {
    this.dataset.slot = 'linear-progress'
    this.replaceChildren(slotPart(this.ownerDocument, 'span', 'linear-progress-track', []), this.#indicator)
  }

  protected sync(signal: AbortSignal) {
    if (this.ariaLabel === null) {
      this.setAttribute('aria-label', 'Progress')
      return
    }
    const geometry = progress(this.value, this.max)
    this.syncProgress(this, geometry, signal)
    setAttributes(this, { 'data-value': geometry.value, 'data-max': geometry.maximum })
    this.style.setProperty('--m3-progress-width', `${geometry.percent ?? 0}%`)
    if (geometry.value !== null) {
      if (this.#stop.parentNode !== this) this.append(this.#stop)
    } else this.#stop.remove()
    if (this.wavy) {
      this.#wave ??= this.#createWave()
      if (this.#wave.parentNode !== this.#indicator) this.#indicator.append(this.#wave)
    } else this.#wave?.remove()
  }

  #createWave() {
    const doc = this.ownerDocument
    const id = nextId('loom-progress-wave')
    const svg = doc.createElementNS(svgNamespace, 'svg')
    const defs = doc.createElementNS(svgNamespace, 'defs')
    const pattern = doc.createElementNS(svgNamespace, 'pattern')
    const path = doc.createElementNS(svgNamespace, 'path')
    const rect = doc.createElementNS(svgNamespace, 'rect')
    setAttributes(svg, { 'data-slot': 'linear-progress-wave', 'aria-hidden': true })
    setAttributes(pattern, { id, ...linearWave.pattern })
    setAttributes(path, linearWave.path)
    setAttributes(rect, { width: '100%', height: '100%', fill: `url(#${id})` })
    pattern.append(path)
    defs.append(pattern)
    svg.append(defs, rect)
    return svg
  }
}

export function defineCircularProgress() { defineElement('loom-circular-progress', LoomCircularProgressElement) }
export function defineLinearProgress() { defineElement('loom-linear-progress', LoomLinearProgressElement) }
export function defineProgress() {
  defineCircularProgress()
  defineLinearProgress()
}

declare global {
  interface HTMLElementTagNameMap {
    'loom-circular-progress': LoomCircularProgressElement
    'loom-linear-progress': LoomLinearProgressElement
  }
}
