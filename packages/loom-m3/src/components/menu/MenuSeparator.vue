<script lang="ts">
import type { DropdownMenuSeparatorProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface MenuSeparatorProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DropdownMenuSeparator as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuSeparator } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<MenuSeparatorProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="menu-separator" :class="cn(menuSeparator, className)" />
</template>
