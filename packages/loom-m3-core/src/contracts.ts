import type { ActionTone, MenuLayout, MenuSurface, SheetSide } from './types.js'

type BooleanAttribute = boolean | 'true' | 'false'
type PressedAttribute = BooleanAttribute | 'mixed'
type ButtonType = 'button' | 'submit' | 'reset'

interface ToggleOptions {
  toggle?: boolean
  selected?: BooleanAttribute
  ariaPressed?: PressedAttribute | null
  nativeButton?: boolean
}

export function resolveToggleAttributes({ toggle, selected, ariaPressed, nativeButton = true }: ToggleOptions) {
  const pressed = selected === true || selected === 'true'
  const current = toggle || selected !== undefined ? pressed : ariaPressed === true || ariaPressed === 'true'
  return {
    nextSelected: !current,
    attributes: {
      'aria-pressed': toggle && nativeButton ? pressed : ariaPressed ?? (nativeButton && selected !== undefined ? pressed : undefined),
      'data-selected': toggle || selected !== undefined ? String(pressed) : undefined,
      'data-toggle': toggle && nativeButton ? '' : undefined,
    },
  }
}

interface ActionOptions<Tag, Role> extends ToggleOptions {
  as?: Tag
  defaultTag?: Tag
  href?: string | URL | null
  type?: ButtonType | null
  disabled?: boolean
  role?: Role | null
  ariaDisabled?: BooleanAttribute | null
  tone?: ActionTone
}

export function resolveActionAttributes<Tag extends string | object = never, Role extends string = never>({
  as, defaultTag, href, type = 'button', disabled, role, ariaDisabled, tone, toggle, selected, ariaPressed,
}: ActionOptions<Tag, Role>) {
  const tag = as ?? (href == null ? defaultTag ?? 'button' : 'a')
  const nativeButton = tag === 'button'
  const link = tag === 'a'
  const disabledRole: 'link' | undefined = link && disabled ? 'link' : undefined
  const selection = resolveToggleAttributes({ nativeButton, toggle, selected, ariaPressed })
  return {
    tag,
    attributes: {
      href: link && !disabled ? href ?? undefined : undefined,
      type: nativeButton ? type ?? undefined : undefined,
      disabled: nativeButton && disabled ? true : undefined,
      role: role ?? disabledRole,
      'aria-disabled': ariaDisabled ?? (!nativeButton && disabled ? true : undefined),
      'data-disabled': disabled ? '' : undefined,
      'data-tone': tone === 'error' ? tone : undefined,
      ...selection.attributes,
    },
  }
}

interface FieldOptions {
  supportingText?: string
  errorText?: string
  error?: boolean
  ariaInvalid?: unknown
  ariaDescribedBy?: unknown
  supportingId?: string
  descriptionId?: string
  value?: string
  placeholder?: string | null
  prefix?: string
  focused?: boolean
}

export function resolveFieldState({
  supportingText, errorText, error, ariaInvalid, ariaDescribedBy, supportingId, descriptionId,
  value, placeholder, prefix, focused,
}: FieldOptions) {
  const supporting = errorText || supportingText
  const invalid: boolean | 'grammar' | 'spelling' | undefined = error || errorText || ariaInvalid === true || ariaInvalid === 'true'
    ? true
    : ariaInvalid === 'grammar' || ariaInvalid === 'spelling' ? ariaInvalid
    : ariaInvalid === false || ariaInvalid === 'false' ? false
    : undefined
  const description = [typeof ariaDescribedBy === 'string' ? ariaDescribedBy.trim() : undefined, supporting && supportingId, descriptionId]
    .filter(Boolean).join(' ') || undefined
  return {
    supporting,
    ariaInvalid: invalid,
    invalid: invalid !== undefined && invalid !== false,
    describedBy: description,
    floated: Boolean(focused || value || placeholder || prefix),
  }
}

export function formatFieldCounter(length: number, maxLength: number, separator = ' / ') {
  return `${length}${separator}${maxLength}`
}

interface BadgeOptions {
  count?: number
  max?: number
  label?: string
  showZero?: boolean
  dot?: boolean
  hasContent?: boolean
}

export function resolveBadgeState({ count, max = 999, label, showZero, dot, hasContent }: BadgeOptions) {
  if (dot) return { kind: 'dot' } as const
  if (label !== undefined) return { kind: 'label', text: label } as const
  if (hasContent) return { kind: 'slot' } as const
  if (count === undefined || (count === 0 && !showZero)) return { kind: 'hidden' } as const
  return { kind: 'count', text: count > max ? `${max}+` : String(count) } as const
}

export const MENU_SIDE_OFFSET = 0
export const SUBMENU_SIDE_OFFSET = 2
export const TOOLTIP_SIDE_OFFSET = 6
export const POPOVER_SIDE_OFFSET = 4
export const SELECT_SIDE_OFFSET = 4

export function resolveMenuSurface(layout: MenuLayout, vibrant?: boolean): MenuSurface {
  if (!vibrant) return layout
  return layout === 'grouped' ? 'grouped-vibrant' : 'vibrant'
}

export function resolveSheetDefaults(side: SheetSide, showDragHandle?: boolean, showCloseButton?: boolean) {
  return {
    showDragHandle: side === 'bottom' && (showDragHandle ?? true),
    showCloseButton: showCloseButton ?? side !== 'bottom',
  }
}
