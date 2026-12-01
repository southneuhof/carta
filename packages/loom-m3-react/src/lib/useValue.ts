import { useState } from 'react'

export function useValue<T>(controlled: T | undefined, initial: T, onChange?: (value: T) => void) {
  const [local, setLocal] = useState(initial)
  const value = controlled === undefined ? local : controlled

  function setValue(next: T) {
    if (Object.is(value, next)) return
    if (controlled === undefined) setLocal(next)
    onChange?.(next)
  }

  return [value, setValue] as const
}
