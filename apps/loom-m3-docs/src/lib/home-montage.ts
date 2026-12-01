import { gsap } from 'gsap'
import { createYellowWave, yellowWaveDuration } from './yellow-wave'

type Playback = 'play' | 'pause' | 'still'

export const homeSceneSize = { width: 960, height: 540 }

export interface HomeMotionScene {
  create: (context: CanvasRenderingContext2D) => (time: number) => void
  duration: number
  fit: 'cover' | 'contain-bottom' | 'stretch'
}

const yellow: HomeMotionScene = { create: createYellowWave, duration: yellowWaveDuration, fit: 'stretch' }

export function createHomeLoop({ canvas, scene = yellow, onTime }: {
  canvas: HTMLCanvasElement
  scene?: HomeMotionScene
  onTime?: (time: number) => void
}) {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) return

  const { create, duration, fit } = scene
  const drawScene = create(context)
  const playhead = { time: 0 }
  let lastTime = -1

  const draw = () => {
    if (lastTime === playhead.time) return
    lastTime = playhead.time
    drawScene(playhead.time)
    onTime?.(playhead.time)
  }

  const resize = () => {
    const resolution = Math.min(window.devicePixelRatio, 2)
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * resolution))
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * resolution))
    const { width, height } = homeSceneSize
    const scaleX = canvas.width / width
    const scaleY = canvas.height / height
    if (fit === 'stretch') {
      context.setTransform(scaleX, 0, 0, scaleY, 0, 0)
    } else {
      const bottomAligned = fit === 'contain-bottom'
      const scale = bottomAligned ? Math.min(scaleX, scaleY) : Math.max(scaleX, scaleY)
      const offsetX = (canvas.width - width * scale) / 2
      const verticalSpace = canvas.height - height * scale
      const offsetY = bottomAligned ? verticalSpace : verticalSpace / 2
      context.setTransform(scale, 0, 0, scale, offsetX, offsetY)
    }
    lastTime = -1
    draw()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  const timeline = gsap.timeline({ paused: true, repeat: -1, onUpdate: draw })
  timeline.to(playhead, { time: duration, duration, ease: 'none' })

  return {
    duration,
    setPlayback(playback: Playback) {
      if (playback === 'still') timeline.pause(0, false)
      else timeline.paused(playback === 'pause')
    },
    seek(time: number) {
      timeline.pause(time, false)
      draw()
    },
    dispose() {
      observer.disconnect()
      timeline.kill()
    },
  }
}
