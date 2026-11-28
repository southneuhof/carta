<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface FabMenuItemProps {
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { inject } from 'vue'
import { cn } from '../../lib/cn'
import { fabMenuContext } from './context'

const props = defineProps<FabMenuItemProps>()
const emit = defineEmits<{ select: [event: MouseEvent] }>()
const close = inject(fabMenuContext, undefined)

function select(event: MouseEvent) {
  if (props.disabled) return
  emit('select', event)
  close?.()
}
</script>

<template>
  <button
    type="button"
    :disabled="disabled"
    data-slot="fab-menu-item"
    :class="cn('h-14 px-5 inline-flex items-center gap-3 rounded-[28px] bg-primary-container text-on-primary-container shadow-elevation-3 m3-label-large m3-state-layer m3-focus-ring cursor-pointer whitespace-nowrap disabled:cursor-default disabled:opacity-38', props.class)"
    @click="select"
  >
    <span v-if="$slots.icon" data-slot="fab-menu-item-icon" aria-hidden="true" class="inline-flex size-6 shrink-0 [&>svg]:size-6">
      <slot name="icon" />
    </span>
    <slot />
  </button>
</template>
