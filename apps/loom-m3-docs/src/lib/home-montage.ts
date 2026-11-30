import { gsap } from 'gsap'
import { createHomeScene, homeSceneDuration, homeSceneSize } from './home-motion-scene'
import { createMergeStudy, mergeStudyDuration } from './motion-studies'
import { createYellowWave, yellowWaveDuration } from './yellow-wave'

type Playback = 'play' | 'pause' | 'still'

const scenes = {
  tiles: { create: createHomeScene, duration: homeSceneDuration },
  yellow: { create: createYellowWave, duration: yellowWaveDuration },
  merge: import.meta.env.DEV ? { create: createMergeStudy, duration: mergeStudyDuration } : undefined,
}

export type HomeScene = keyof typeof scenes

export function createHomeLoop({ canvas, scene, onTime }: {
  canvas: HTMLCanvasElement
  scene: HomeScene
  onTime?: (time: number) => void
}) {
  const definition = scenes[scene]
  const context = canvas.getContext('2d', { alpha: false })
  if (!definition || !context) return

  const { create, duration } = definition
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
    const cover = Math.max(scaleX, scaleY)
    if (scene === 'yellow') context.setTransform(scaleX, 0, 0, scaleY, 0, 0)
    else context.setTransform(cover, 0, 0, cover, (canvas.width - width * cover) / 2, (canvas.height - height * cover) / 2)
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
