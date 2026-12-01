import type { ReactNode } from 'react'
import type { NavigationRailAlignment } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Dialog, DialogTrigger } from '@ui-sdk/react/dialog'
import type { HTMLAttributes } from '../lib/attributes'
import { ModalSurface } from '../lib/ModalSurface'
import { ModalContext, useModal } from '../lib/modal'
import { Primitive } from '../lib/Primitive'
import { useValue } from '../lib/useValue'
import { RailExpanded } from './NavigationItem'

type RailContent = ReactNode | ((scope: { close: () => void }) => ReactNode)

export interface NavigationRailProps extends HTMLAttributes<'nav'> {
  align?: NavigationRailAlignment
  expanded?: boolean
  defaultExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  modal?: boolean
  ariaLabel?: string
  header?: RailContent
  footer?: RailContent
  trigger?: ReactNode
}

function RailDialog({ expanded, onExpandedChange, trigger, ariaLabel, dir, children }: {
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  trigger?: ReactNode
  ariaLabel: string
  dir?: string
  children: ReactNode
}) {
  const modal = useModal({ open: expanded, onOpenChange: onExpandedChange })
  return (
    <ModalContext.Provider value={modal.context}>
      <Dialog {...modal.props}>
        {trigger != null && <DialogTrigger render={bindings => <Primitive {...bindings} asChild>{trigger}</Primitive>} />}
        <ModalSurface kind="dialog" data-variant="navigation-rail" aria-label={ariaLabel} dir={dir}
          closeOnEscape closeOnOutsideClick>
          {children}
        </ModalSurface>
      </Dialog>
    </ModalContext.Provider>
  )
}

export function NavigationRail({
  header, children, footer, trigger, align = 'top', expanded, defaultExpanded = false, onExpandedChange,
  modal, ariaLabel = 'Primary navigation', 'aria-label': ariaLabelAttribute, className, ...props
}: NavigationRailProps) {
  const [open, setOpen] = useValue(expanded, defaultExpanded, onExpandedChange)
  const label = ariaLabelAttribute ?? ariaLabel
  const scope = { close: () => setOpen(false) }
  const rail = (
    <nav {...props} aria-label={label} data-slot="navigation-rail" data-align={align}
      data-expanded={open} data-modal={modal || undefined} className={cn(className)}>
      {header != null && <div data-slot="navigation-rail-header">{typeof header === 'function' ? header(scope) : header}</div>}
      <div data-slot="navigation-rail-items">{children}</div>
      {footer != null && <div data-slot="navigation-rail-footer">{typeof footer === 'function' ? footer(scope) : footer}</div>}
    </nav>
  )

  return (
    <RailExpanded.Provider value={open}>
      {modal ? (
        <RailDialog expanded={open} onExpandedChange={setOpen} trigger={trigger} ariaLabel={label} dir={props.dir}>
          {rail}
        </RailDialog>
      ) : rail}
    </RailExpanded.Provider>
  )
}
