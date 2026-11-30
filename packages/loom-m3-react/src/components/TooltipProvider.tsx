import { createContext, type ReactNode } from 'react'

export const TooltipDelay = createContext<number | undefined>(undefined)

export interface TooltipProviderProps {
  delay?: number
  children?: ReactNode
}

export function TooltipProvider({ delay, children }: TooltipProviderProps) {
  return <TooltipDelay.Provider value={delay}>{children}</TooltipDelay.Provider>
}
