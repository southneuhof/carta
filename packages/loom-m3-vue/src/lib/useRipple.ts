import { installRipple } from '@southneuhof/loom-m3-core'
import { onMounted } from 'vue'

export function useRipple(): void {
  onMounted(() => installRipple(document))
}
