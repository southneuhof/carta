import { useState } from 'react'
import { Fab } from '@southneuhof/loom-m3-react'
import type { FabColor } from '@southneuhof/loom-m3-core'

export default function FabDemo() {
  const star = 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'
  const [lastFabAction, setLastFabAction] = useState('')
  const solidColors = [
    { color: 'solid-primary', label: 'Create a project' },
    { color: 'solid-secondary', label: 'Pin a project' },
    { color: 'solid-tertiary', label: 'Star a project' },
  ] satisfies { color: FabColor; label: string }[]

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <Fab
          size="sm"
          ariaLabel="Add favorite"
          onClick={() => setLastFabAction('Favorite added')}
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d={star} />
            </svg>
          }
        />
        <Fab
          color="secondary"
          ariaLabel="Pin favorite"
          onClick={() => setLastFabAction('Favorite pinned')}
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d={star} />
            </svg>
          }
        />
        <Fab
          size="lg"
          color="tertiary"
          ariaLabel="Save favorite"
          onClick={() => setLastFabAction('Favorite saved')}
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d={star} />
            </svg>
          }
        />
        <Fab size="md" color="surface" extended lowered onClick={() => setLastFabAction('Project created')}>
          New project
        </Fab>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {solidColors.map(({ color, label }) => (
          <Fab
            key={color}
            color={color}
            aria-label={label}
            onClick={() => setLastFabAction(label)}
            icon={
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d={star} />
              </svg>
            }
          />
        ))}
      </div>
      {lastFabAction && <output className="m3-body-medium">{lastFabAction}</output>}
    </div>
  )
}
