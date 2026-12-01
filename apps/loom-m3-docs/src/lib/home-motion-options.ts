export const defaultHomeMotion = 'yellow'

export const homeMotionOptions = [
  { id: 'tiles', label: 'Shape tiles' },
  { id: 'yellow', label: 'Yellow wave' },
  { id: 'blue', label: 'Blue ripple' },
  { id: 'hill', label: 'Rolling orange' },
  { id: 'sweep', label: 'Color sweep' },
] as const

export type HomeMotionOption = typeof homeMotionOptions[number]['id']

export function parseHomeMotionOption(value: string | null): HomeMotionOption {
  return homeMotionOptions.find(option => option.id === value)?.id ?? defaultHomeMotion
}
