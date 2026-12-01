import { createContext, useState, type ReactNode } from 'react'
import { createPopoverController, Popover as Root } from '@ui-sdk/react/popover'
import { preserveOutsidePress, type FloatingInteractionProps, type FloatingReference } from '../lib/floating'

export interface PopoverProps {
  open?: boolean
  defaultOpen?: boolean
  modal?: boolean
  onOpenChange?: (open: boolean) => void
  children?: ReactNode | ((scope: { close: () => void }) => ReactNode)
}

export const PopoverContext = createContext<{
  trigger: HTMLElement | null
  setTrigger: (trigger: HTMLElement | null) => void
  anchor: FloatingReference | null
  setAnchor: (anchor: FloatingReference | null) => void
  setPreserve: (preserve: FloatingInteractionProps['preserveOutsideInteraction']) => void
} | null>(null)

export function Popover({ children, modal, onOpenChange, ...props }: PopoverProps) {
  const [controller] = useState(() => createPopoverController<unknown, string>())
  const [trigger, setTrigger] = useState<HTMLElement | null>(null)
  const [anchor, setAnchor] = useState<FloatingReference | null>(null)
  const [preserve, setPreserve] = useState<FloatingInteractionProps['preserveOutsideInteraction']>()
  return (
    <PopoverContext.Provider value={{ trigger, setTrigger, anchor, setAnchor, setPreserve }}>
      <Root {...props} controller={controller} modal={preserve ? false : modal} onOpenChange={(open, details) => {
        if (!open && preserveOutsidePress({
          reason: details.reason === 'focus-out' ? 'outside-press' : details.reason, event: details.event, cancel: details.cancel,
        }, preserve)) return
        onOpenChange?.(open)
      }}>
        {typeof children === 'function' ? children({ close: () => controller.close() }) : children}
      </Root>
    </PopoverContext.Provider>
  )
}
