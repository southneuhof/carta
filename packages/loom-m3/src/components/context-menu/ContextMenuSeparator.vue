<script lang="ts">
import type { ContextMenuSeparatorProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ContextMenuSeparatorProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ContextMenuSeparator as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuSeparator } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ContextMenuSeparatorProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="context-menu-separator" :class="cn(menuSeparator, className)" />
</template>
