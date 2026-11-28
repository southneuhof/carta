<script lang="ts">
import type { DropdownMenuTriggerProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface MenuTriggerProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DropdownMenuTrigger as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<MenuTriggerProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="menu-trigger" :class="cn(className)">
    <slot />
  </Root>
</template>
