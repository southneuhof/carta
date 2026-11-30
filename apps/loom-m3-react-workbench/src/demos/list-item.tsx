import { useState } from 'react'
import { Badge, Divider, ListItem } from '@southneuhof/loom-m3-react'

export default function ListItemDemo() {
  const [notification, setNotification] = useState('Mentions')
  const preferences = [
    { label: 'All updates', detail: 'Every update in projects you follow' },
    { label: 'Mentions', detail: 'Messages that mention you' },
    { label: 'Paused', detail: 'Silence project notifications' },
  ]

  return (
    <>
      <ul className="overflow-hidden rounded-m3-md border border-outline-variant">
        <ListItem as="li" trailing={<Badge count={8} aria-label="8 unread" />}>
          {' '}
          Inbox{' '}
        </ListItem>
        <li role="presentation">
          <Divider />
        </li>
        <ListItem
          as="li"
          lines={2}
          selected
          supporting={'Weekly project summary'}
          trailing={<Badge count={1000} />}
        >
          {' '}
          Project updates{' '}
        </ListItem>
        <li role="presentation">
          <Divider />
        </li>
        <ListItem
          as="li"
          lines={3}
          overline={'Engineering'}
          supporting={'Version 1.4 is ready'}
          trailing={<Badge dot aria-label="Unread" />}
        >
          {' '}
          Release notes{' '}
        </ListItem>
      </ul>
      <div role="group" aria-label="Project notifications">
        {preferences.map(({ label, detail }) => (
          <ListItem
            key={label}
            as="button"
            variant="segmented"
            lines={2}
            selected={notification === label}
            aria-pressed={notification === label}
            onClick={() => setNotification(label)}
            supporting={detail}
            trailing={
              notification === label ? (
                <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
                  <path d="m9 16.2-4.2-4.2-1.4 1.4L9 19 21 7l-1.4-1.4z" />
                </svg>
              ) : undefined
            }
          >
            {label}{' '}
          </ListItem>
        ))}
      </div>
    </>
  )
}
