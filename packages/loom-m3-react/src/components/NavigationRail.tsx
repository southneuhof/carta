import { useId, type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import type { NavigationRailAlignment } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, useRipple, useWebParts } from '../lib/parts'
import { RailExpanded } from './NavigationItem'
export interface NavigationRailProps extends HTMLAttributes<
  'nav',
  'align' | 'expanded' | 'modal' | 'ariaLabel' | 'header' | 'children' | 'footer' | 'trigger'
> {
  align?: NavigationRailAlignment
  expanded?: boolean
  modal?: boolean
  ariaLabel?: string

  header?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  trigger?: ReactNode
}
async function register() {
  await import('@ui-sdk/web/dialog')
  const { defineSdkSlots } = await import('@southneuhof/loom-m3-web/sdk-slots')
  defineSdkSlots()
  const { installNavigationRailExpand } = await import('@southneuhof/loom-m3-web/navigation-rail-expand')
  installNavigationRailExpand()
}
export function NavigationRail({ header, children, footer, trigger, ...props }: NavigationRailProps) {
  const reactId = useId()
  useRipple()
  useWebParts(register)
  const {
    align = 'top',
    expanded,
    modal,
    ariaLabel = 'Primary navigation',
    'aria-label': ariaLabelAttribute,
    ...attributes
  } = props
  const label = ariaLabelAttribute ?? ariaLabel
  const dialogId = modal ? `m3-rail-${reactId}` : undefined
  return (
    <>
      {(() => {
        const rail = (
          <nav
            {...attributes}
            aria-label={label}
            data-slot="navigation-rail"
            data-align={align}
            data-expanded={modal || expanded ? '' : undefined}
            data-modal={modal ? '' : undefined}
            data-rail-dialog={dialogId}
          >
            {Boolean(header) && <div data-slot="navigation-rail-header">{header}</div>}
            <div data-slot="navigation-rail-items"><RailExpanded.Provider value={Boolean(modal || expanded)}>{children}</RailExpanded.Provider></div>
            {Boolean(footer) && <div data-slot="navigation-rail-footer">{footer}</div>}
          </nav>
        )

        return modal ? (
          <loom-sdk-slots>
            <ui-dialog id={dialogId} default-open={expanded} modal="true">
              {Boolean(trigger) && <ui-dialog-trigger>{trigger}</ui-dialog-trigger>}
              <ui-dialog-backdrop data-slot="dialog-overlay" data-loom-slot="dialog-overlay" hidden />
              <ui-dialog-content
                aria-label={label}
                dir={attributes.dir}
                data-slot="dialog-content"
                data-variant="navigation-rail"
                final-focus="trigger"
                hidden
              >
                {rail}
              </ui-dialog-content>
            </ui-dialog>
          </loom-sdk-slots>
        ) : (
          rail
        )
      })()}
    </>
  )
}
