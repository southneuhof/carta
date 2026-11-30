import { useState } from 'react'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@southneuhof/loom-m3-react'

export default function ContextMenuDemo({
  hideOutput,
  modelValue,
  onValueChange,
}: { hideOutput?: boolean } & { modelValue?: string; onValueChange?: (value: string) => void } = {}) {
  const [internal, setInternal] = useState('')
  const menuAction = modelValue ?? internal

  function setMenuAction(value: string) {
    setInternal(value)
    onValueChange?.(value)
  }

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger
          tabIndex={0}
          className="rounded-m3-md border border-dashed border-outline p-6 m3-body-medium text-on-surface-variant m3-focus-ring"
        >
          {' '}
          Right-click for file actions{' '}
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onSelect={() => setMenuAction('Duplicate')}>Duplicate</ContextMenuItem>
          <ContextMenuItem onSelect={() => setMenuAction('Move to folder')}>Move to folder</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      {menuAction && !hideOutput && (
        <output className="m3-body-medium text-on-surface-variant">Selected {menuAction}</output>
      )}
    </>
  )
}
