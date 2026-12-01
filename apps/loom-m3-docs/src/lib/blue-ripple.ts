import { blueRippleOutline } from './blue-ripple-outline'
import { homeSceneSize } from './home-montage'
import { outlineTrack } from './motion-outlines'

const phaseRate = 24
const openingPhase = 146
export const blueRippleDuration = blueRippleOutline.end / phaseRate

export function createBlueRipple(context: CanvasRenderingContext2D) {
  const sample = outlineTrack(blueRippleOutline)
  return (time: number) => {
    const phase = ((time % blueRippleDuration) * phaseRate + openingPhase) % blueRippleOutline.end
    context.fillStyle = '#b6fe02'
    context.fillRect(0, 0, homeSceneSize.width, homeSceneSize.height)
    context.save()
    context.scale(3, 3)
    context.fillStyle = '#a2d3fe'
    context.fill(sample(phase))
    context.restore()
  }
}
