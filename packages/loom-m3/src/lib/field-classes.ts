import type { FunctionalComponent } from 'vue'

export type FieldVariant = 'filled' | 'outlined'

interface FieldState {
  focused: boolean
  invalid: boolean
  disabled: boolean
}

export const fastEffects = 'duration-(--md-sys-motion-spring-fast-effects-duration) ease-(--md-sys-motion-spring-fast-effects)'
export const fastSpatial = 'duration-(--md-sys-motion-spring-fast-spatial-duration) ease-(--md-sys-motion-spring-fast-spatial)'

export const fieldContainer = 'relative min-h-14'
export const filledField = 'rounded-t-m3-xs rounded-b-none bg-surface-container-highest'
export const fieldControl = 'min-w-0 flex-1 bg-transparent m3-body-large text-on-surface outline-none placeholder:text-on-surface-variant disabled:text-on-surface/38 disabled:placeholder:text-on-surface/38'
export const fieldSupporting = 'flex items-start justify-between gap-4 px-4 pt-1 m3-body-small'

export function fieldOutline({ focused, invalid, disabled }: FieldState) {
  return [
    'pointer-events-none absolute inset-0 m-0 min-w-0 rounded-m3-xs px-3 py-0 transition-colors',
    fastEffects,
    focused && !disabled ? 'border-2' : 'border',
    disabled ? 'border-on-surface/12' : invalid ? 'border-error' : focused ? 'border-primary' : 'border-outline',
  ]
}

export function fieldNotch(floated: boolean) {
  return ['invisible block h-0 truncate m3-body-small', floated ? 'max-w-full px-1' : 'max-w-0']
}

export function fieldIndicator({ focused, invalid, disabled }: FieldState) {
  return [
    'pointer-events-none absolute inset-x-0 bottom-0 origin-bottom transition-[scale,background-color]',
    fastEffects,
    'h-px',
    focused && !disabled && 'scale-y-200',
    disabled ? 'bg-on-surface/12' : invalid ? 'bg-error' : focused ? 'bg-primary' : 'bg-on-surface-variant',
  ]
}

export function fieldLabel({ focused, invalid, disabled, variant, floated, leading }: FieldState & {
  variant: FieldVariant
  floated: boolean
  leading?: boolean
}) {
  return [
    'pointer-events-none absolute z-10 max-w-[calc(100%-2rem)] truncate transition-[top,translate,font-size,line-height,color,inset-inline-start]',
    fastEffects,
    floated
      ? ['start-4 m3-body-small', variant === 'outlined' ? 'top-0 -translate-y-1/2' : 'top-2']
      : ['top-7 -translate-y-1/2 m3-body-large', leading ? 'start-12 max-w-[calc(100%-4rem)]' : 'start-4'],
    disabled ? 'text-on-surface/38' : invalid ? 'text-error' : focused ? 'text-primary' : 'text-on-surface-variant',
  ]
}

export function fieldSupportingColor({ invalid, disabled }: Pick<FieldState, 'invalid' | 'disabled'>) {
  return disabled ? 'text-on-surface/38' : invalid ? 'text-error' : 'text-on-surface-variant'
}

export const FieldChildren: FunctionalComponent = (_, { slots }) => slots.default?.()
