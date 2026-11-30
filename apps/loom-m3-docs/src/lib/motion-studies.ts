import { homeSceneSize } from './home-motion-scene'
import { drawMetaballs } from './motion-outlines'
import { motionTrack } from './motion-track'

export const mergeStudyDuration = 8

const separation = motionTrack([[0, 210], [.5, 210], [2.5, 52], [4, 52], [6.5, 210], [mergeStudyDuration, 210]])
const radius = motionTrack([[0, 110], [.5, 110], [2.5, 100], [4, 100], [6.5, 110], [mergeStudyDuration, 110]])

export function createMergeStudy(context: CanvasRenderingContext2D) {
  const { width, height } = homeSceneSize
  return (time: number) => {
    context.fillStyle = '#576af9'
    context.fillRect(0, 0, width, height)
    const offset = separation(time)
    const size = radius(time)
    drawMetaballs(context, [
      { x: width / 2 - offset, y: height / 2, radius: size },
      { x: width / 2 + offset, y: height / 2, radius: size },
    ], '#b6fe02', 70)
  }
}
