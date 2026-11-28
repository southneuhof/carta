<script lang="ts">
import type { DropdownMenuLabelProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface MenuLabelProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DropdownMenuLabel as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuLabel } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<MenuLabelProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="menu-label" :class="cn(menuLabel, className)">
    <slot />
  </Root>
</template>
