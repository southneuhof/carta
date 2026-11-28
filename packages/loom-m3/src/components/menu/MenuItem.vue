<script lang="ts">
import type { DropdownMenuItemProps as RootProps, DropdownMenuItemEmits } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface MenuItemProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DropdownMenuItem as Root, useForwardPropsEmits } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuIcon, menuItem } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<MenuItemProps>()
const emit = defineEmits<DropdownMenuItemEmits>()
const forwarded = useForwardPropsEmits(props, emit)
</script>

<template>
  <Root v-bind="forwarded" data-slot="menu-item" :class="cn(menuItem, className)">
    <span v-if="$slots.leading" data-slot="menu-item-leading" aria-hidden="true" :class="menuIcon">
      <slot name="leading" />
    </span>
    <slot />
    <span v-if="$slots.trailing" data-slot="menu-item-trailing" class="ms-auto" :class="menuIcon">
      <slot name="trailing" />
    </span>
  </Root>
</template>
