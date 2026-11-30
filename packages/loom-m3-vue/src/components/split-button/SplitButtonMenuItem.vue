<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface SplitButtonMenuItemProps {
  disabled?: boolean
  textValue?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { MenuItem } from '../menu'

const props = defineProps<SplitButtonMenuItemProps>()
const emit = defineEmits<{ select: [event: Event] }>()
</script>

<template>
  <MenuItem v-bind="props" data-slot="split-button-menu-item" @select="emit('select', $event)">
    <template v-if="$slots.leading" #leading><slot name="leading" /></template>
    <slot />
    <template v-if="$slots.trailing" #trailing><slot name="trailing" /></template>
  </MenuItem>
</template>
