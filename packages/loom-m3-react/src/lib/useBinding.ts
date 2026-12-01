import { useCallback } from 'react'

export function useBinding<T extends Element>(bind: (element: T) => void | (() => void)) {
  return useCallback((element: T | null) => {
    if (element) return bind(element)
  }, [bind])
}
