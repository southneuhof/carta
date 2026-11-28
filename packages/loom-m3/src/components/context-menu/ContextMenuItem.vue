<script lang="ts">
import type { ContextMenuItemProps as RootProps, ContextMenuItemEmits } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ContextMenuItemProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ContextMenuItem as Root, useForwardPropsEmits } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuIcon, menuItem } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ContextMenuItemProps>()
const emit = defineEmits<ContextMenuItemEmits>()
const forwarded = useForwardPropsEmits(props, emit)
</script>

<template>
  <Root v-bind="forwarded" data-slot="context-menu-item" :class="cn(menuItem, className)">
    <span v-if="$slots.leading" data-slot="context-menu-item-leading" aria-hidden="true" :class="menuIcon">
      <slot name="leading" />
    </span>
    <slot />
    <span v-if="$slots.trailing" data-slot="context-menu-item-trailing" class="ms-auto" :class="menuIcon">
      <slot name="trailing" />
    </span>
  </Root>
</template>
