import { useState } from 'react'
import { FabMenu, FabMenuItem } from '@southneuhof/loom-m3-react'

export default function FabMenuDemo() {
  const [lastFabMenuAction, setLastFabMenuAction] = useState('')

  return (
    <div className="flex min-h-58 items-end justify-between gap-4">
      {lastFabMenuAction && <output className="m3-body-medium">{lastFabMenuAction}</output>}
      <FabMenu className="ms-auto" ariaLabel="Create" closeAriaLabel="Close create actions">
        <FabMenuItem onSelect={() => setLastFabMenuAction('Folder created')}>New folder</FabMenuItem>
        <FabMenuItem onSelect={() => setLastFabMenuAction('Document created')}>New document</FabMenuItem>
      </FabMenu>
    </div>
  )
}
