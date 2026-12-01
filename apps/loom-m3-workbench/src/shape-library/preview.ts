import {
  createMaterialShapeMorph, materialShapeNames, materialShapePath, type MaterialShapeName,
} from '@southneuhof/loom-m3-core/shapes'

export const initialPair: { from: MaterialShapeName; to: MaterialShapeName } = { from: 'Sunny', to: 'Cookie4Sided' }

export const shapeSamples = () => materialShapeNames.map(name => ({
  name,
  label: name.replace(/([a-z0-9])(?=[A-Z])|([a-z])(?=[0-9])/g, '$1$2 '),
  path: materialShapePath(name),
}))

type ValueControl = HTMLElement & { value?: unknown }

function eventValue(event: Event, control: ValueControl): unknown {
  if (event instanceof CustomEvent) {
    const detail: unknown = event.detail
    if (detail && typeof detail === 'object' && 'value' in detail) return detail.value
  }
  return control.value
}

export function bindShapePreview(root: HTMLElement) {
  const controls = root.querySelector<HTMLFieldSetElement>('[data-shape-controls]')
  const from = root.querySelector<ValueControl>('[name="from"]')
  const to = root.querySelector<ValueControl>('[name="to"]')
  const scrubber = root.querySelector<ValueControl>('[data-shape-slider], input[name="progress"]')
  const button = root.querySelector<HTMLButtonElement>('[data-shape-play]')
  const output = root.querySelector('[data-shape-progress]')
  const path = root.querySelector('[data-shape-morph] path')
  const view = root.ownerDocument.defaultView
  if (!controls || !from || !to || !scrubber || !button || !output || !path || !view) return

  const listeners = new AbortController()
  const { signal } = listeners
  const motion = view.matchMedia('(prefers-reduced-motion: reduce)')
  const native = scrubber instanceof HTMLInputElement
  let morph = createMaterialShapeMorph(initialPair)
  let animation: Animation | undefined
  let frame = 0
  let progress = 0
  let updatingSlider = false

  const paint = (value: number) => {
    progress = value
    const percent = Math.round(Math.max(0, Math.min(1, value)) * 100)
    path.setAttribute('d', morph(value))
    output.textContent = `${percent}%`

    const current = scrubber.value
    if (Number(Array.isArray(current) ? current[0] : current) === percent) return
    updatingSlider = true
    try {
      scrubber.value = native ? String(percent) : [percent]
    } finally {
      updatingSlider = false
    }
  }

  const stop = () => {
    view.cancelAnimationFrame(frame)
    animation?.cancel()
    animation = undefined
    button.textContent = 'Play morph'
  }

  const select = (startValue: unknown, endValue: unknown) => {
    const start = materialShapeNames.find(name => name === startValue) ?? initialPair.from
    const end = materialShapeNames.find(name => name === endValue) ?? initialPair.to
    stop()
    morph = createMaterialShapeMorph({ from: start, to: end })
    paint(0)
  }

  const selectEvent = native ? 'change' : 'valuechange'
  from.addEventListener(selectEvent, event => select(eventValue(event, from), to.value), { signal })
  to.addEventListener(selectEvent, event => select(from.value, eventValue(event, to)), { signal })
  scrubber.addEventListener(native ? 'input' : 'valuechange', event => {
    if (updatingSlider) return
    const value = eventValue(event, scrubber)
    const percent = Array.isArray(value) ? value[0] : value
    if (typeof percent !== 'number' && typeof percent !== 'string') return
    stop()
    paint(Number(percent) / 100)
  }, { signal })
  button.addEventListener('click', () => {
    if (animation) {
      stop()
      return
    }
    if (motion.matches) {
      paint(progress === 1 ? 0 : 1)
      return
    }

    const styles = view.getComputedStyle(root)
    const durationToken = styles.getPropertyValue('--md-sys-motion-spring-fast-spatial-duration').trim()
    const duration = Number.parseFloat(durationToken) * (durationToken.endsWith('ms') ? 1 : 1000)
    const easing = styles.getPropertyValue('--md-sys-motion-spring-fast-spatial').trim()
    if (!(duration > 0) || !easing) {
      paint(1)
      return
    }

    const initial = progress === 1 ? 0 : progress
    const playback = path.animate([], { duration, easing, fill: 'both' })
    animation = playback
    paint(initial)
    button.textContent = 'Pause morph'

    const tick = () => {
      if (playback.playState === 'finished') {
        paint(1)
        stop()
        return
      }
      const fraction = playback.effect?.getComputedTiming().progress ?? 0
      paint(initial + (1 - initial) * fraction)
      frame = view.requestAnimationFrame(tick)
    }
    frame = view.requestAnimationFrame(tick)
  }, { signal })
  motion.addEventListener('change', stop, { signal })
  select(from.value, to.value)
  controls.disabled = false

  return () => {
    listeners.abort()
    stop()
  }
}
