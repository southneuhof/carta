import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'
import { createMenuController, Menu as Root } from '@ui-sdk/react/menu'
import { preserveOutsidePress, type FloatingInteractionProps } from '../lib/floating'

export interface MenuProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  dir?: 'ltr' | 'rtl'
  modal?: boolean
  loop?: boolean
  children?: ReactNode
}

export type MenuPolicy = FloatingInteractionProps & { loop?: boolean }

export const MenuContext = createContext<{
  dir?: MenuProps['dir']
  trigger: HTMLElement | null
  setTrigger: (trigger: HTMLElement | null) => void
  setPolicy: (policy: MenuPolicy | undefined) => void
} | null>(null)

export function useMenuPolicy({ loop, autoFocusOnOpen, preserveOutsideInteraction }: MenuPolicy) {
  const context = useContext(MenuContext)
  const setPolicy = context?.setPolicy
  useLayoutEffect(() => {
    setPolicy?.({ loop, autoFocusOnOpen, preserveOutsideInteraction })
    return () => setPolicy?.(undefined)
  }, [setPolicy, loop, autoFocusOnOpen, preserveOutsideInteraction])
  return context
}

export function Menu({ dir, modal, loop, onOpenChange, children, ...props }: MenuProps) {
  const [controller] = useState(() => createMenuController())
  const [trigger, setTrigger] = useState<HTMLElement | null>(null)
  const [policy, setPolicy] = useState<MenuPolicy>()
  const interactive = Boolean(policy?.preserveOutsideInteraction) || policy?.autoFocusOnOpen === false

  return (
    <MenuContext.Provider value={{ dir, trigger, setTrigger, setPolicy }}>
      <Root {...props} controller={controller} modal={interactive ? false : modal} loop={policy?.loop ?? loop ?? false}
        onOpenChange={(open, details) => {
          if (!open && preserveOutsidePress({
            reason: details.reason === 'focus-out' ? 'outside-press' : details.reason, event: details.event, cancel: details.cancel,
          }, policy?.preserveOutsideInteraction)) return
          if (open && policy?.autoFocusOnOpen === false && details.reason !== 'imperative') {
            details.cancel()
            queueMicrotask(() => {
              if (!controller.isOpen()) void controller.open({ focus: 'none' })
            })
            return
          }
          onOpenChange?.(open)
        }}>
        {children}
      </Root>
    </MenuContext.Provider>
  )
}
