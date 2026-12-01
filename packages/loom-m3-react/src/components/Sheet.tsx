import type { ReactNode } from 'react'
import { Dialog as SdkDialog } from '@ui-sdk/react/dialog'
import { ModalContext, useModal, type ModalRootProps } from '../lib/modal'

export interface SheetProps extends ModalRootProps {
  children?: ReactNode | ((scope: { open: boolean; close: () => void }) => ReactNode)
}

export function Sheet({ children, ...options }: SheetProps) {
  const { context, props, setOpen } = useModal(options)
  return (
    <ModalContext.Provider value={context}>
      <SdkDialog {...props} presentation="dialog">
        {typeof children === 'function' ? children({ open: props.open, close: () => setOpen(false) }) : children}
      </SdkDialog>
    </ModalContext.Provider>
  )
}
