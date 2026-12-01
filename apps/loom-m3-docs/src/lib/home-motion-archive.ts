import { createBlueRipple, blueRippleDuration } from './blue-ripple'
import { createColorSweep, colorSweepDuration } from './color-sweep'
import type { HomeMotionScene } from './home-montage'
import type { defaultHomeMotion, HomeMotionOption } from './home-motion-options'
import { createHomeScene, homeSceneDuration } from './home-motion-scene'
import { createMergeStudy, mergeStudyDuration } from './motion-studies'
import { createRollingHill, rollingHillDuration } from './rolling-hill'

type ArchivedScene = Exclude<HomeMotionOption, typeof defaultHomeMotion> | 'merge'

export const archivedScenes = {
  tiles: { create: createHomeScene, duration: homeSceneDuration, fit: 'cover' },
  blue: { create: createBlueRipple, duration: blueRippleDuration, fit: 'stretch' },
  hill: { create: createRollingHill, duration: rollingHillDuration, fit: 'contain-bottom' },
  sweep: { create: createColorSweep, duration: colorSweepDuration, fit: 'stretch' },
  merge: { create: createMergeStudy, duration: mergeStudyDuration, fit: 'cover' },
} satisfies Record<ArchivedScene, HomeMotionScene>
