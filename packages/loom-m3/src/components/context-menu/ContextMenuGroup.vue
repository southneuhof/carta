<script lang="ts">
import type { ContextMenuGroupProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ContextMenuGroupProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ContextMenuGroup as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuGroup } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ContextMenuGroupProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="context-menu-group" :class="cn(menuGroup, className)">
    <slot />
  </Root>
</template>
