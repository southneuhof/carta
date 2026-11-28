<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface SplitButtonMenuItemProps {
  disabled?: boolean
  textValue?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DropdownMenuItem } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuIcon, menuItem } from '../../lib/menu-classes'

const props = defineProps<SplitButtonMenuItemProps>()
const emit = defineEmits<{ select: [event: Event] }>()
</script>

<template>
  <DropdownMenuItem
    data-slot="split-button-menu-item"
    :disabled="disabled"
    :text-value="textValue"
    :class="cn(menuItem, props.class)"
    @select="emit('select', $event)"
  >
    <span v-if="$slots.leading" data-slot="split-button-menu-item-leading" aria-hidden="true" :class="menuIcon">
      <slot name="leading" />
    </span>
    <slot />
    <span v-if="$slots.trailing" data-slot="split-button-menu-item-trailing" aria-hidden="true" class="ms-auto" :class="menuIcon">
      <slot name="trailing" />
    </span>
  </DropdownMenuItem>
</template>
