import { useEffect } from 'react'
import { installRipple } from '@southneuhof/loom-m3-core/dom/ripple'

export function useRipple() {
  useEffect(() => { installRipple(document) }, [])
}
