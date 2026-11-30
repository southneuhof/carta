import { useState } from 'react'

export function useToggle(selected: boolean | undefined, initial: boolean, onChange?: (selected: boolean) => void) {
  const [internal, setInternal] = useState(initial)
  const value = selected ?? internal

  function toggle() {
    setInternal(!value)
    onChange?.(!value)
  }

  return [value, toggle] as const
}
