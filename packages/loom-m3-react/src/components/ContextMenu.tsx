import { createContext } from 'react'
import { Menu, type MenuProps } from './Menu'

export interface ContextMenuProps extends MenuProps {
  pressOpenDelay?: number
}

export const ContextMenuDelay = createContext<number | undefined>(undefined)

export function ContextMenu({ pressOpenDelay = 700, ...props }: ContextMenuProps) {
  return <ContextMenuDelay.Provider value={pressOpenDelay}><Menu {...props} /></ContextMenuDelay.Provider>
}
