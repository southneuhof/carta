import '@ui-sdk/web/slider'
import { resolveSliderGeometry, sliderThumbLabel } from '@southneuhof/loom-m3-core/math/slider'
import type { ActionSize, Orientation } from '@southneuhof/loom-m3-core'
import { actionSizes } from '../internal/action.js'
import { boolAttr, defineElement, dispatch, ensureRipple, enumAttr, LoomElement, numAttr, optionalPart, reflectBool, reflectStr, setAttributes, slotPart, strAttr } from '../internal/dom.js'
import type { Slots } from '../internal/dom.js'

const orientations: readonly Orientation[] = ['horizontal', 'vertical']

function sliderValues(source: string | null): number[] {
  if (!source?.trim()) return []
  const plain = source.trim()
  let values: unknown = plain.split(',')
  if (plain.startsWith('[')) {
    try {
      values = JSON.parse(plain)
    } catch {
      return []
    }
  }
  if (!Array.isArray(values)) return []
  return values.flatMap(entry => {
    const value = typeof entry === 'number' || (typeof entry === 'string' && entry.trim()) ? Number(entry) : NaN
    return Number.isFinite(value) ? [value] : []
  })
}

export class LoomSliderElement extends LoomElement {
  static override observedAttributes = [
    'value', 'min', 'max', 'step', 'disabled', 'show-stops', 'show-value-indicator',
    'orientation', 'size', 'centered', 'aria-label', 'name', 'form',
  ]

  #slider = this.ownerDocument.createElement('ui-slider')
  #control = this.ownerDocument.createElement('ui-slider-control')
  #track = this.ownerDocument.createElement('ui-slider-track')
  #range = slotPart(this.ownerDocument, 'div', 'slider-range', [])
  #insetIcon?: HTMLElement
  #thumbs: { thumb: HTMLElement; output: HTMLElement }[] = []
  #stops: HTMLElement[] = []
  #valueAttribute: string | null = null

  get value(): number[] {
    const current = this.#slider.value
    if (current !== undefined) return Array.isArray(current) ? [...current] : [current]
    return this.#geometry(sliderValues(this.getAttribute('value'))).values
  }
  set value(value: number[]) {
    if (!this.#slider.api) {
      reflectStr(this, 'value', JSON.stringify(value))
      return
    }
    this.#setValue(value)
    if (this.isConnected) this.#render(this.#geometry(this.value))
  }
  get min() { return numAttr(this, 'min') ?? 0 }
  set min(value: number) { reflectStr(this, 'min', value) }
  get max() { return Math.max(this.min, numAttr(this, 'max') ?? 100) }
  set max(value: number) { reflectStr(this, 'max', value) }
  get step() {
    const step = numAttr(this, 'step') ?? 1
    return step > 0 ? step : 1
  }
  set step(value: number) { reflectStr(this, 'step', value) }
  get disabled() { return boolAttr(this, 'disabled') }
  set disabled(value: boolean) { reflectBool(this, 'disabled', value) }
  get showStops() { return boolAttr(this, 'show-stops') }
  set showStops(value: boolean) { reflectBool(this, 'show-stops', value) }
  get showValueIndicator() { return boolAttr(this, 'show-value-indicator', true) }
  set showValueIndicator(value: boolean) { reflectBool(this, 'show-value-indicator', value, true) }
  get orientation() { return enumAttr(this, 'orientation', orientations, 'horizontal') }
  set orientation(value: Orientation) { reflectStr(this, 'orientation', value) }
  get size() { return enumAttr(this, 'size', actionSizes, 'xs') }
  set size(value: ActionSize) { reflectStr(this, 'size', value) }
  get centered() { return boolAttr(this, 'centered') }
  set centered(value: boolean) { reflectBool(this, 'centered', value) }
  get name() { return strAttr(this, 'name') }
  set name(value: string | undefined) { reflectStr(this, 'name', value) }

  override focus(options?: FocusOptions) {
    this.#control.querySelector('input')?.focus(options)
  }

  protected setup(slots: Slots) {
    const doc = this.ownerDocument
    ensureRipple(doc)
    this.#slider.dataset.slot = 'slider'
    this.#control.dataset.slot = 'slider-control'
    this.#track.dataset.slot = 'slider-track'
    const indicator = doc.createElement('ui-slider-indicator')
    indicator.setAttribute('data-loom-slider-range', '')
    indicator.append(this.#range)
    this.#track.append(indicator)
    this.#control.append(this.#track)
    this.#slider.append(this.#control)
    this.#insetIcon = optionalPart(doc, 'span', 'slider-inset-icon', slots.named.get('inset-icon'), { 'aria-hidden': true })[0]
    this.#valueAttribute = this.getAttribute('value')
    const geometry = this.#geometry(sliderValues(this.#valueAttribute))
    this.#syncOptions()
    reflectStr(this.#slider, 'default-value', geometry.values.join('/'))
    this.#render(geometry)
    this.replaceChildren(this.#slider)
  }

  protected sync(signal: AbortSignal) {
    this.#syncOptions()
    const source = this.getAttribute('value')
    if (source !== this.#valueAttribute) {
      this.#valueAttribute = source
      this.#setValue(sliderValues(source))
    }
    this.#render(this.#geometry(this.value))
    this.#slider.addEventListener('valuechange', event => {
      queueMicrotask(() => {
        if (!this.isConnected || event.defaultPrevented || signal.aborted) return
        const value = this.value
        this.#render(this.#geometry(value))
        dispatch(this, 'valuechange', { value })
      })
    }, { signal })
  }

  #setValue(value: number[]) {
    const { values } = this.#geometry(value)
    this.#slider.value = values.length === 1 ? values[0] ?? this.min : values
  }

  #geometry(values: number[]) {
    return resolveSliderGeometry({ min: this.min, max: this.max, step: this.step, values, centered: this.centered, showStops: this.showStops })
  }

  #syncOptions() {
    setAttributes(this.#slider, {
      min: this.min, max: this.max, step: this.step, orientation: this.orientation,
      'data-orientation': this.orientation, disabled: this.disabled, 'data-size': this.size,
      name: this.name, form: strAttr(this, 'form'),
    })
  }

  #render(geometry: ReturnType<typeof resolveSliderGeometry>) {
    const { values, centeredTrack, activeStart, activeSize, thumbPercents, stops, isStopActive } = geometry
    const doc = this.ownerDocument
    this.#slider.toggleAttribute('data-centered', centeredTrack)
    this.#range.style.setProperty('--m3-slider-active-start', `${activeStart}%`)
    this.#range.style.setProperty('--m3-slider-active-size', `${activeSize}%`)
    const icon = this.#insetIcon
    this.#range.toggleAttribute('data-inset-icon', !centeredTrack && values.length === 1 && Boolean(icon))
    if (icon) {
      if (this.#range.hasAttribute('data-inset-icon')) {
        if (icon.parentNode !== this.#range) this.#range.append(icon)
      } else icon.remove()
    }
    while (this.#thumbs.length > values.length) this.#thumbs.pop()?.thumb.remove()
    values.forEach((value, index) => {
      let part = this.#thumbs[index]
      if (!part) {
        const thumb = doc.createElement('ui-slider-thumb')
        setAttributes(thumb, { 'data-slot': 'slider-thumb', 'data-m3-slider-positioned': '', index })
        part = { thumb, output: slotPart(doc, 'span', 'slider-value-indicator', [], { 'aria-hidden': true }) }
        this.#thumbs.push(part)
      }
      const { thumb, output } = part
      const label = sliderThumbLabel(this.ariaLabel ?? undefined, values.length, index)
      reflectStr(thumb, 'aria-label', label)
      thumb.style.setProperty('--slider-thumb-position', `${thumbPercents[index]}%`)
      if (this.showValueIndicator) {
        output.textContent = String(value)
        if (output.parentNode !== thumb) thumb.append(output)
      } else output.remove()
      if (thumb.parentNode !== this.#control) this.#control.append(thumb)
    })
    while (this.#stops.length > stops.length) this.#stops.pop()?.remove()
    stops.forEach(({ value, position }, index) => {
      let stop = this.#stops[index]
      if (!stop) {
        stop = slotPart(doc, 'span', 'slider-stop', [], { 'aria-hidden': true })
        this.#stops.push(stop)
        this.#track.append(stop)
      }
      stop.dataset.value = String(value)
      stop.style.setProperty('--m3-slider-stop-position', String(position))
      stop.toggleAttribute('data-active', isStopActive(value))
    })
  }
}

export function defineSlider() { defineElement('loom-slider', LoomSliderElement) }

declare global {
  interface HTMLElementTagNameMap {
    'loom-slider': LoomSliderElement
  }
}
