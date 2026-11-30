<script lang="ts">
import type { TooltipContentProps } from './TooltipContent.vue'

export interface TooltipProviderProps {
  delayDuration?: number
  skipDelayDuration?: number
  disableHoverableContent?: boolean
  disableClosingTrigger?: boolean
  disabled?: boolean
  ignoreNonKeyboardFocus?: boolean
  content?: TooltipContentProps
}
</script>

<script setup lang="ts">
import { provide } from 'vue'
import { tooltipProvider } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TooltipProviderProps>(), {
  delayDuration: 700,
  skipDelayDuration: 300,
})

const opened = new Set<symbol>()
let lastClosed = -Infinity

provide(tooltipProvider, {
  props,
  skipDelay: () => props.skipDelayDuration > 0 && (opened.size > 0 || Date.now() - lastClosed < props.skipDelayDuration),
  setOpen(tooltip, open) {
    if (open) opened.add(tooltip)
    else if (opened.delete(tooltip)) lastClosed = Date.now()
  },
})
</script>

<template>
  <slot />
</template>
