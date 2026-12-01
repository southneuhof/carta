import { circularWave, hasCircularWave } from '../math/progress.js'

export function bindCircularProgress(element: SVGSVGElement) {
  const track = element.querySelector('[data-slot="circular-progress-track"]')
  const indicator = element.querySelector('[data-slot="circular-progress-indicator"]')
  const view = element.ownerDocument.defaultView ?? window

  const motion = view.matchMedia('(prefers-reduced-motion: reduce)')
  let visible = false
  let frameId = 0
  let startTime: number | undefined
  let percent: number | null = null
  let frame: ReturnType<typeof circularWave>

  function draw(elapsed: number) {
    const paths = frame(percent, elapsed)
    track?.setAttribute('d', paths.track ?? '')
    indicator?.setAttribute('d', paths.indicator ?? '')
  }

  function tick(time: number) {
    startTime ??= time
    draw(time - startTime)
    frameId = view.requestAnimationFrame(tick)
  }

  function sync() {
    view.cancelAnimationFrame(frameId)
    if (motion.matches || !hasCircularWave(percent)) {
      startTime = undefined
      draw(0)
    } else if (visible) {
      frameId = view.requestAnimationFrame(tick)
    }
  }

  function read() {
    const value = element.getAttribute('aria-valuenow')
    percent = value === null ? null : Number(value) / Number(element.getAttribute('aria-valuemax')) * 100
    frame = circularWave(element.width.baseVal.value, Number(element.getAttribute('stroke-width')))
    sync()
  }

  const intersection = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting)
    sync()
  })
  const changes = new MutationObserver(read)
  read()
  intersection.observe(element)
  changes.observe(element, { attributeFilter: ['aria-valuenow', 'aria-valuemax', 'width', 'stroke-width'] })
  motion.addEventListener('change', sync)
  return () => {
    view.cancelAnimationFrame(frameId)
    changes.disconnect()
    intersection.disconnect()
    motion.removeEventListener('change', sync)
  }
}
