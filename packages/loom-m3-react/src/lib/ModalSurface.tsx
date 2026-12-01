import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { DialogBackdrop, DialogContent } from '@ui-sdk/react/dialog'
import { Primitive, type PrimitiveOptions } from './Primitive'
import type { HTMLAttributes } from './attributes'
import { useModalSurface, type ModalInteractionProps, type ModalTeleport } from './modal'

interface ModalSurfaceProps extends HTMLAttributes<'div'>, ModalInteractionProps, PrimitiveOptions {
  kind: 'dialog' | 'sheet'
  teleport?: ModalTeleport
  motion?: boolean
  fullScreen?: boolean
}

export function ModalSurface({
  kind, teleport = true, motion, fullScreen, as, asChild, className, children,
  autoFocusOnOpen = true, restoreFocusOnClose = true, closeOnEscape, closeOnOutsideClick, preserveOutsideInteraction,
  'data-slot': dataSlot, ...props
}: ModalSurfaceProps) {
  const modal = useModalSurface({ teleport, closeOnEscape, closeOnOutsideClick, preserveOutsideInteraction })
  return (
    <>
      {modal && (
        <DialogBackdrop
          render={bindings => <div {...bindings} data-slot={`${kind}-overlay`}
            data-variant={fullScreen ? 'fullscreen' : undefined} className={motion ? 'm3-scrim-motion' : undefined} />}
        />
      )}
      <DialogContent
        {...props}
        inline={teleport === false}
        initialFocus={autoFocusOnOpen ? 'auto' : 'none'}
        finalFocus={restoreFocusOnClose ? 'trigger' : 'none'}
        className={cn(motion && kind === 'dialog' && 'm3-dialog-motion', className)}
        render={bindings => (
          <Primitive {...bindings} as={as} asChild={asChild} data-slot={dataSlot ?? `${kind}-content`}>
            {kind === 'dialog' && motion && !asChild ? <div data-slot="dialog-body">{children}</div> : children}
          </Primitive>
        )}
      />
    </>
  )
}
