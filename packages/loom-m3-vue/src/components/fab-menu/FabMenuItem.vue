<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface FabMenuItemProps {
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { inject } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { fabMenuContext } from './context'
import { useRipple } from '../../lib/useRipple'

const props = defineProps<FabMenuItemProps>()
const emit = defineEmits<{ select: [event: MouseEvent] }>()
const close = inject(fabMenuContext, undefined)

function select(event: MouseEvent) {
  if (props.disabled) return
  emit('select', event)
  close?.()
}

useRipple()
</script>

<template>
  <button
    type="button"
    :disabled="disabled"
    data-slot="fab-menu-item" data-m3-action="fab-menu-item"
    :data-disabled="disabled ? '' : undefined"
    :class="cn(props.class)"
    @click="select"
  >
    <span v-if="$slots.icon" data-slot="fab-menu-item-icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <slot />
  </button>
</template>
