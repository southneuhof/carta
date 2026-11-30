import { gsap } from 'gsap'
import { createHomeScene, homeSceneDuration, homeSceneSize } from './home-motion-scene'
import { createMergeStudy, mergeStudyDuration } from './motion-studies'

type Playback = 'play' | 'pause' | 'still'

export function createHomeLoop(canvas: HTMLCanvasElement, onTime?: (time: number) => void, mergeStudy = false) {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) return

  const isMergeStudy = import.meta.env.DEV && mergeStudy
  const drawScene = isMergeStudy ? createMergeStudy(context) : createHomeScene(context)
  const duration = isMergeStudy ? mergeStudyDuration : homeSceneDuration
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
    const scale = Math.max(canvas.width / width, canvas.height / height)
    context.setTransform(scale, 0, 0, scale, (canvas.width - width * scale) / 2, (canvas.height - height * scale) / 2)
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
