<script lang="ts">
import type { DropdownMenuGroupProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface MenuGroupProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DropdownMenuGroup as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuGroup } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<MenuGroupProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="menu-group" :class="cn(menuGroup, className)">
    <slot />
  </Root>
</template>
