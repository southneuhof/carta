import { type ComponentProps, type ReactNode } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import { MenuContent } from './MenuContent'
import { useWebParts } from '../lib/parts'
export type MenuSubContentProps = Omit<ComponentProps<typeof MenuContent>, 'sub'> & {
  children?: ReactNode
}
async function register() {
  const { defineSdkSlots } = await import('@southneuhof/loom-m3-web/sdk-slots')
  defineSdkSlots()
}
export function MenuSubContent({ children, ...props }: MenuSubContentProps) {
  useWebParts(register)

  return (
    <loom-sdk-slots>
      <MenuContent data-slot="menu-sub-content" sideOffset={2} {...props} sub>
        {children}
      </MenuContent>
    </loom-sdk-slots>
  )
}
