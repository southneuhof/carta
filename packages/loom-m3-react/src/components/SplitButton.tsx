import { type MouseEvent, type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import type {
  ActionSize,
  ActionTone,
  Alignment,
  MenuLayout,
  SplitButtonVariant,
} from '@southneuhof/loom-m3-core'
import { Menu } from './Menu'
import { MenuContent } from './MenuContent'
import { type HTMLAttributes, useRipple, useWebParts } from '../lib/parts'
export interface SplitButtonProps extends HTMLAttributes<
  'div',
  | 'variant'
  | 'size'
  | 'tone'
  | 'disabled'
  | 'menuAriaLabel'
  | 'menuEnabled'
  | 'menuLayout'
  | 'menuVibrant'
  | 'align'
  | 'sideOffset'
  | 'open'
  | 'onClick'
  | 'href'
  | 'type'
  | 'leading'
  | 'primary'
  | 'children'
  | 'trailing'
  | 'trailingIcon'
  | 'menu'
> {
  variant?: SplitButtonVariant
  size?: ActionSize
  tone?: ActionTone
  disabled?: boolean
  menuAriaLabel?: string
  menuEnabled?: boolean
  menuLayout?: MenuLayout
  menuVibrant?: boolean
  align?: Alignment
  sideOffset?: number
  open?: boolean
  onClick?: (event: MouseEvent<HTMLElement>) => void
  href?: string
  type?: 'button' | 'submit' | 'reset'

  leading?: ReactNode
  primary?: ReactNode
  children?: ReactNode
  trailing?: ReactNode
  trailingIcon?: ReactNode
  menu?: ReactNode
}
async function register() {
  const { defineSdkSlots } = await import('@southneuhof/loom-m3-web/sdk-slots')
  defineSdkSlots()
}
export function SplitButton({
  leading,
  primary,
  children,
  trailing,
  trailingIcon,
  menu,
  ...props
}: SplitButtonProps) {
  useRipple()
  useWebParts(register)
  const {
    variant = 'filled',
    size = 'sm',
    tone = 'default',
    disabled,
    menuAriaLabel = 'More options',
    menuEnabled = true,
    menuLayout = 'standard',
    menuVibrant,
    align = 'end',
    sideOffset = 4,
    open,
    onClick,
    href,
    type = 'button',
    ...attributes
  } = props
  const Primary = href === undefined ? 'button' : 'a'
  const triggerAttrs = menuEnabled ? { disabled } : {}
  const Trailing = menuEnabled ? 'ui-menu-trigger' : 'span'
  return (
    <loom-sdk-slots>
      <Menu defaultOpen={open}>
        <div
          {...attributes}
          data-slot="split-button"
          data-variant={variant}
          data-tone={tone}
          data-size={size}
          data-disabled={disabled ? '' : undefined}
        >
          <Primary
            href={Primary === 'a' && !disabled ? href : undefined}
            type={Primary === 'button' ? type : undefined}
            disabled={Primary === 'button' && disabled}
            role={Primary === 'a' && disabled ? 'link' : undefined}
            aria-disabled={Primary === 'a' && disabled ? true : undefined}
            onClick={onClick}
            data-slot="split-button-leading"
            data-m3-action="split-button-leading"
            data-variant={variant}
            data-size={size}
            data-tone={tone}
          >
            {Boolean(leading) && (
              <span data-slot="split-button-leading-icon" aria-hidden="true">
                {leading}
              </span>
            )}
            {primary ?? <>{children}</>}
          </Primary>
          <Trailing {...triggerAttrs} data-loom-split-trigger="">
            <button
              type="button"
              data-slot="split-button-trailing"
              data-m3-action="split-button-trailing"
              disabled={disabled || !menuEnabled}
              data-variant={variant}
              data-size={size}
              data-tone={tone}
              aria-label={menuAriaLabel}
              aria-expanded={menuEnabled ? Boolean(open) : undefined}
              aria-haspopup={menuEnabled ? 'menu' : undefined}
            >
              <span data-slot="split-button-trailing-icon" aria-hidden="true">
                {trailing ?? (
                  <>
                    {trailingIcon ?? (
                      <>
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="m6 9 6 6 6-6z" />
                        </svg>
                      </>
                    )}
                  </>
                )}
              </span>
            </button>
          </Trailing>
          {menuEnabled && (
            <MenuContent
              data-slot="split-button-menu"
              layout={menuLayout}
              vibrant={menuVibrant}
              align={align}
              sideOffset={sideOffset}
            >
              {menu}
            </MenuContent>
          )}
        </div>
      </Menu>
    </loom-sdk-slots>
  )
}
