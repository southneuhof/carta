export type ActionSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type ActionShape = 'round' | 'square'
export type ActionTone = 'default' | 'error'

export const actionBase =
  'inline-flex h-(--m3-btn-height) shrink-0 cursor-pointer items-center justify-center whitespace-nowrap m3-action-motion m3-state-layer m3-focus-ring focus-visible:z-10'

export const disabledAction = 'pointer-events-none cursor-default text-on-surface/38'

export const actionSizes = {
  xs: '[--m3-btn-height:--spacing(8)] [--m3-btn-icon:20px] [--m3-btn-radius-square:12px] [--m3-btn-radius-pressed:8px] m3-touch-target',
  sm: '[--m3-btn-height:--spacing(10)] [--m3-btn-icon:24px] [--m3-btn-radius-square:12px] [--m3-btn-radius-pressed:8px] m3-touch-target',
  md: '[--m3-btn-height:--spacing(14)] [--m3-btn-icon:24px] [--m3-btn-radius-square:16px] [--m3-btn-radius-pressed:12px]',
  lg: '[--m3-btn-height:--spacing(24)] [--m3-btn-icon:32px] [--m3-btn-radius-square:28px] [--m3-btn-radius-pressed:16px]',
  xl: '[--m3-btn-height:--spacing(34)] [--m3-btn-icon:40px] [--m3-btn-radius-square:28px] [--m3-btn-radius-pressed:16px]',
} satisfies Record<ActionSize, string>

export const labelSizes = {
  xs: 'px-3 gap-1 m3-label-large',
  sm: 'px-4 gap-2 m3-label-large [--m3-btn-icon:20px]',
  md: 'px-6 gap-2 m3-title-medium',
  lg: 'px-12 gap-3 m3-headline-small',
  xl: 'px-16 gap-4 m3-headline-large',
} satisfies Record<ActionSize, string>

export const actionIcon =
  'inline-flex shrink-0 items-center justify-center [&>svg]:size-[var(--m3-btn-icon)] [&>i]:text-[var(--m3-btn-icon)] [&>i]:leading-none [&>span]:text-[var(--m3-btn-icon)] [&>span]:leading-none'

const actionColors = {
  elevated: {
    rest: 'bg-surface-container-low text-primary shadow-elevation-1 hover:shadow-elevation-2',
    selected: 'bg-primary text-on-primary shadow-elevation-1',
    disabled: 'bg-on-surface/10 shadow-none',
  },
  filled: {
    rest: 'bg-primary text-on-primary',
    selected: 'bg-primary text-on-primary',
    disabled: 'bg-on-surface/10 shadow-none',
  },
  tonal: {
    rest: 'bg-secondary-container text-on-secondary-container',
    selected: 'bg-secondary text-on-secondary',
    disabled: 'bg-on-surface/10 shadow-none',
  },
  outlined: {
    rest: 'bg-transparent text-on-surface-variant border border-outline-variant',
    selected: 'bg-inverse-surface text-inverse-on-surface border border-transparent',
    disabled: 'bg-transparent border border-on-surface/12',
  },
  text: {
    rest: 'bg-transparent text-primary',
    selected: 'bg-primary/12 text-primary',
    disabled: 'bg-transparent',
  },
  standard: {
    rest: 'bg-transparent text-on-surface-variant',
    selected: 'bg-transparent text-primary',
    disabled: 'bg-transparent',
  },
}

export type ActionVariant = keyof typeof actionColors

const errorActionColors = {
  elevated: {
    rest: 'bg-surface-container-low text-error shadow-elevation-1 hover:shadow-elevation-2',
    selected: 'bg-error text-on-error shadow-elevation-1',
  },
  filled: {
    rest: 'bg-error text-on-error',
    selected: 'bg-error text-on-error',
  },
  tonal: {
    rest: 'bg-error-container text-on-error-container',
    selected: 'bg-error text-on-error',
  },
  outlined: {
    rest: 'bg-transparent text-error border border-error',
    selected: 'bg-error text-on-error border border-transparent',
  },
  text: {
    rest: 'bg-transparent text-error',
    selected: 'bg-error/12 text-error',
  },
  standard: {
    rest: 'bg-transparent text-error',
    selected: 'bg-transparent text-error',
  },
} satisfies Record<ActionVariant, { rest: string; selected: string }>

export function actionColor(variant: ActionVariant, disabled: boolean, toggle = false, selected = false, tone: ActionTone = 'default') {
  if (disabled) return [actionColors[variant].disabled, disabledAction]
  const colors = tone === 'error' ? errorActionColors[variant] : actionColors[variant]
  if (toggle && selected) return colors.selected
  if (toggle && variant === 'filled') {
    return tone === 'error' ? 'bg-surface-container text-error' : 'bg-surface-container text-on-surface-variant'
  }
  return colors.rest
}

export function actionRadius(shape: ActionShape, selected: boolean, disabled: boolean) {
  const round = (shape === 'round') !== selected
  return [
    round ? 'rounded-[var(--m3-btn-radius-round)]' : 'rounded-[var(--m3-btn-radius-square)]',
    !disabled && 'active:rounded-[var(--m3-btn-radius-pressed)]',
  ]
}
