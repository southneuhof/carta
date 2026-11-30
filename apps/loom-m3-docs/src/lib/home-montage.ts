import { gsap } from 'gsap'
import type loop from '../assets/home-loop.json'
import clippingUrl from '../assets/home-loop-clipping.json?url'
import loopUrl from '../assets/home-loop.json?url'
import { prepareContourTransition, type ClippedMotif, type ContourTransition } from './home-loop-contours'

type Playback = 'play' | 'pause' | 'still'

export async function createHomeLoop(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const [loopResponse, clippingResponse] = await Promise.all([fetch(loopUrl, { signal }), fetch(clippingUrl, { signal })])
  if (!loopResponse.ok || !clippingResponse.ok) throw new Error('Could not load the home animation.')
  const [data, clipped]: [typeof loop, ClippedMotif[]] = await Promise.all([loopResponse.json(), clippingResponse.json()])
  signal.throwIfAborted()
  const { width, height, coordinateScale, framesPerSecond, firstFrame, palette, frames } = data

  const context = canvas.getContext('2d', { alpha: false })
  if (!context) return

  const clippingByFrame = new Map<number, ClippedMotif[]>()
  for (const motif of clipped) {
    const group = clippingByFrame.get(motif.frame)
    if (group) group.push(motif)
    else clippingByFrame.set(motif.frame, [motif])
  }

  const playhead = { frame: 0 }
  const transitions = new Map<number, ContourTransition[]>()
  let lastPosition = -1

  const trace = (from: number[], to = from, progress = 0) => {
    context.moveTo(from[0] + (to[0] - from[0]) * progress, from[1] + (to[1] - from[1]) * progress)
    for (let point = 2; point < from.length; point += 2) {
      const x = from[point] + (to[point] - from[point]) * progress
      const y = from[point + 1] + (to[point + 1] - from[point + 1]) * progress
      context.lineTo(x, y)
    }
    context.closePath()
  }

  const draw = () => {
    const position = (firstFrame + playhead.frame) % frames.length
    if (position === lastPosition) return
    lastPosition = position

    const frame = Math.floor(position)
    const progress = position - frame
    let contours = transitions.get(frame)
    if (!contours) {
      contours = prepareContourTransition(frames[frame], frames[(frame + 1) % frames.length], clippingByFrame.get(frame) ?? [])
      transitions.set(frame, contours)
    }

    context.fillStyle = palette[0]
    context.fillRect(0, 0, width * coordinateScale, height * coordinateScale)

    for (const { color, from, to, motifs } of contours) {
      context.beginPath()
      trace(from, to, progress)
      context.fillStyle = palette[color]
      context.fill()

      if (motifs) {
        context.save()
        context.clip()
        for (const motif of motifs) {
          const sample = motif.samples[Math.round(progress * (motif.samples.length - 1))]
          context.beginPath()
          for (const outline of sample) trace(outline)
          context.fillStyle = palette[motif.color]
          context.fill()
        }
        context.restore()
      }
    }
  }

  const resize = () => {
    const resolution = Math.min(window.devicePixelRatio, 2)
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * resolution))
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * resolution))
    const scale = Math.max(canvas.width / width, canvas.height / height)
    const pointScale = scale / coordinateScale
    context.setTransform(pointScale, 0, 0, pointScale, (canvas.width - width * scale) / 2, (canvas.height - height * scale) / 2)
    lastPosition = -1
    draw()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  const timeline = gsap.timeline({ paused: true, repeat: -1, onUpdate: draw })
  timeline.to(playhead, { frame: frames.length, duration: frames.length / framesPerSecond, ease: 'none' })

  return {
    setPlayback(playback: Playback) {
      if (playback === 'still') timeline.pause(0)
      else timeline.paused(playback === 'pause')
    },
    dispose() {
      observer.disconnect()
      timeline.kill()
    },
  }
}
