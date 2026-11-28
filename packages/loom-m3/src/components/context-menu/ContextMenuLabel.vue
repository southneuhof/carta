<script lang="ts">
import type { ContextMenuLabelProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ContextMenuLabelProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ContextMenuLabel as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuLabel } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ContextMenuLabelProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="context-menu-label" :class="cn(menuLabel, className)">
    <slot />
  </Root>
</template>
