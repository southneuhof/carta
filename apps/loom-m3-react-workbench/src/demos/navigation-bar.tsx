import { useState } from 'react'
import { NavigationBar, NavigationBarItem } from '@southneuhof/loom-m3-react'

export default function NavigationBarDemo({
  modelValue,
  onValueChange,
}: { modelValue?: string; onValueChange?: (value: string) => void } = {}) {
  const [internal, setInternal] = useState('Overview')
  const destination = modelValue ?? internal

  function setDestination(value: string) {
    setInternal(value)
    onValueChange?.(value)
  }
  const destinations = [
    { name: 'Overview', icon: 'M4 4h7v7H4zm9 0h7v7h-7zm-9 9h7v7H4zm9 0h7v7h-7z' },
    { name: 'Files', icon: 'M4 5h6l2 2h8v12H4z' },
    { name: 'Members', icon: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6m0 2c-4 0-7 2-7 4v2h14v-2c0-2-3-4-7-4' },
  ]

  return (
    <NavigationBar itemLayout="horizontal-medium" ariaLabel="Project destinations">
      {destinations.map(item => (
        <NavigationBarItem
          key={item.name}
          active={destination === item.name}
          onClick={() => setDestination(item.name)}
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d={item.icon} />
            </svg>
          }
        >
          {' '}
          {item.name}
        </NavigationBarItem>
      ))}
    </NavigationBar>
  )
}
