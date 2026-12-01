import { type MouseEvent, type ReactNode } from 'react'
import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
import { splitChevron } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type {
  ActionSize,
  ActionTone,
  Alignment,
  MenuLayout,
  SplitButtonVariant,
} from '@southneuhof/loom-m3-core'
import { Menu } from './Menu'
import { MenuContent } from './MenuContent'
import { MenuTrigger } from './MenuTrigger'
import { Button } from './Button'
import { Icon } from '../lib/CloseIcon'
import { Primitive } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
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
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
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
export function SplitButton({
  leading, primary, children, trailing, trailingIcon, menu, variant = 'filled', size = 'sm', tone = 'default',
  disabled, menuAriaLabel = 'More options', menuEnabled = true, menuLayout = 'standard', menuVibrant,
  align = 'end', sideOffset = 4, open, defaultOpen, onOpenChange, onClick, href, type = 'button', className, ...props
}: SplitButtonProps) {
  const action = resolveActionAttributes({ href, disabled, type, tone })
  const segment = (
    <Button variant={variant} size={size} tone={tone} disabled={disabled} asChild>
      {trailing != null ? <Primitive asChild data-slot="split-button-trailing" data-m3-action="split-button-trailing">{trailing}</Primitive> : (
        <button data-slot="split-button-trailing" data-m3-action="split-button-trailing">
          <span data-slot="split-button-trailing-icon" aria-hidden="true">{trailingIcon ?? <Icon icon={splitChevron} />}</span>
        </button>
      )}
    </Button>
  )

  return (
    <Menu open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <div {...props} data-slot="split-button" data-variant={variant} data-size={size} data-tone={action.attributes['data-tone']}
        data-disabled={action.attributes['data-disabled']} className={cn(className)}>
        <Button variant={variant} size={size} tone={tone} disabled={disabled} type={type} asChild onClick={onClick}>
          {primary != null ? <Primitive asChild data-slot="split-button-leading" data-m3-action="split-button-leading">{primary}</Primitive> : (
            <Primitive as={action.tag} {...action.attributes} data-slot="split-button-leading" data-m3-action="split-button-leading">
              {leading != null && <span data-slot="split-button-leading-icon" aria-hidden="true">{leading}</span>}
              {children}
            </Primitive>
          )}
        </Button>
        {menuEnabled ? <MenuTrigger asChild disabled={disabled} aria-label={menuAriaLabel}>{segment}</MenuTrigger>
          : <Primitive asChild aria-label={menuAriaLabel}>{segment}</Primitive>}
        {menuEnabled && <MenuContent data-slot="split-button-menu" layout={menuLayout} vibrant={menuVibrant}
          align={align} sideOffset={sideOffset}>{menu}</MenuContent>}
      </div>
    </Menu>
  )
}
