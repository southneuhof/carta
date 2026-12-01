import { createContext, useState, type ReactNode } from 'react'
import type { TooltipContentProps } from './TooltipContent'

export interface TooltipProviderProps {
  delayDuration?: number
  skipDelayDuration?: number
  disableHoverableContent?: boolean
  disableClosingTrigger?: boolean
  disabled?: boolean
  ignoreNonKeyboardFocus?: boolean
  content?: TooltipContentProps
  children?: ReactNode
}

export const TooltipPolicy = createContext<{
  props: TooltipProviderProps
  skipDelay: () => boolean
  setOpen: (tooltip: symbol, open: boolean) => void
} | null>(null)

export function TooltipProvider({ children, skipDelayDuration = 300, ...props }: TooltipProviderProps) {
  const [group] = useState(() => {
    const opened = new Set<symbol>()
    let lastClosed = -Infinity
    return {
      skipDelay: (duration: number) => duration > 0 && (opened.size > 0 || Date.now() - lastClosed < duration),
      setOpen(tooltip: symbol, open: boolean) {
        if (open) opened.add(tooltip)
        else if (opened.delete(tooltip)) lastClosed = Date.now()
      },
    }
  })
  return (
    <TooltipPolicy.Provider value={{ props, skipDelay: () => group.skipDelay(skipDelayDuration), setOpen: group.setOpen }}>
      {children}
    </TooltipPolicy.Provider>
  )
}
