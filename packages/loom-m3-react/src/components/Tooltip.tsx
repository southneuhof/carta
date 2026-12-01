import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { isFocusFromKeyboard } from '@ui-sdk/core'
import { createTooltipController, Tooltip as Root } from '@ui-sdk/react/tooltip'
import { useValue } from '../lib/useValue'
import { TooltipPolicy } from './TooltipProvider'

export interface TooltipProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  delayDuration?: number
  delay?: number
  closeDelay?: number
  disableHoverableContent?: boolean
  disableClosingTrigger?: boolean
  disabled?: boolean
  ignoreNonKeyboardFocus?: boolean
  children?: ReactNode | ((scope: { open: boolean }) => ReactNode)
}

export type TooltipReference = { getBoundingClientRect: () => DOMRect | DOMRectReadOnly; contextElement?: Element }

export const TooltipContext = createContext<{
  reference?: TooltipReference
  setReference: (value: TooltipReference | undefined) => void
  state: 'closed' | 'delayed-open' | 'instant-open'
  leave: () => void
  focus: (event: FocusEvent) => void
} | null>(null)

export function Tooltip({
  open, defaultOpen = false, delayDuration, delay, closeDelay, disableHoverableContent, disableClosingTrigger,
  disabled, ignoreNonKeyboardFocus, onOpenChange, children,
}: TooltipProps) {
  const provider = useContext(TooltipPolicy)
  const register = provider?.setOpen
  const [controller] = useState(createTooltipController)
  const [token] = useState(() => Symbol())
  const [shown, setOpen] = useValue(open, defaultOpen, onOpenChange)
  const [reference, setReference] = useState<TooltipReference>()
  const [delayed, setDelayed] = useState(false)
  const openedOnHover = useRef(false)
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const inactive = disabled ?? provider?.props.disabled ?? false
  const keyboardOnly = ignoreNonKeyboardFocus ?? provider?.props.ignoreNonKeyboardFocus ?? false

  function clearPending() {
    clearTimeout(pending.current)
    pending.current = undefined
  }

  useEffect(() => {
    clearPending()
    if (!shown) {
      openedOnHover.current = false
      setDelayed(false)
    }
    register?.(token, shown)
    return () => {
      clearPending()
      register?.(token, false)
    }
  }, [shown, register, token])
  useEffect(() => {
    if (inactive) clearPending()
  }, [inactive])

  const state = !shown ? 'closed' : delayed ? 'delayed-open' : 'instant-open'
  return (
    <TooltipContext.Provider value={{
      reference, setReference, state,
      leave() {
        clearPending()
        if (openedOnHover.current && (disableHoverableContent ?? provider?.props.disableHoverableContent)) setOpen(false)
      },
      focus(event) {
        if (!inactive && !keyboardOnly && !isFocusFromKeyboard()) controller.setOpen(true, { reason: 'trigger-focus', event })
      },
    }}>
      <Root open={shown} delay={0} closeDelay={closeDelay} disabled={inactive} controller={controller} type="description"
        closeOnPress={!(disableClosingTrigger ?? provider?.props.disableClosingTrigger)} onOpenChange={(next, details) => {
          clearPending()
          const target = details.event?.target
          if (next && details.reason === 'trigger-focus' && keyboardOnly &&
            target instanceof HTMLElement && !target.matches(':focus-visible')) {
            details.cancel()
            return
          }
          openedOnHover.current = next && details.reason === 'trigger-hover'
          const duration = openedOnHover.current && !provider?.skipDelay() ? delayDuration ?? delay ?? provider?.props.delayDuration ?? 700 : 0
          if (duration > 0) {
            details.cancel()
            pending.current = setTimeout(() => {
              pending.current = undefined
              setDelayed(true)
              setOpen(true)
            }, duration)
            return
          }
          setDelayed(false)
          setOpen(next)
        }}>
        {typeof children === 'function' ? children({ open: shown }) : children}
      </Root>
    </TooltipContext.Provider>
  )
}
