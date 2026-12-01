import { useContext, useState, type ReactNode } from 'react'
import { MenuSub as Root } from '@ui-sdk/react/menu'
import { MenuContext, type MenuProps, type MenuPolicy } from './Menu'

export interface MenuSubProps extends Pick<MenuProps, 'open' | 'defaultOpen' | 'onOpenChange' | 'loop'> {
  delay?: number
  children?: ReactNode
}

export function MenuSub({ loop, children, ...props }: MenuSubProps) {
  const dir = useContext(MenuContext)?.dir
  const [trigger, setTrigger] = useState<HTMLElement | null>(null)
  const [policy, setPolicy] = useState<MenuPolicy>()
  return (
    <MenuContext.Provider value={{ dir, trigger, setTrigger, setPolicy }}>
      <Root {...props} loop={policy?.loop ?? loop ?? false}>{children}</Root>
    </MenuContext.Provider>
  )
}
