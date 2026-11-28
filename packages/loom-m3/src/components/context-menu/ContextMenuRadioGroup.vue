<script lang="ts">
import type { ContextMenuRadioGroupProps as RootProps, ContextMenuRadioGroupEmits } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ContextMenuRadioGroupProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ContextMenuRadioGroup as Root, useForwardPropsEmits } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuStack } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ContextMenuRadioGroupProps>()
const emit = defineEmits<ContextMenuRadioGroupEmits>()
const forwarded = useForwardPropsEmits(props, emit)
</script>

<template>
  <Root v-slot="slotProps" v-bind="forwarded" data-slot="context-menu-radio-group" :class="cn(menuStack, className)">
    <slot v-bind="slotProps" />
  </Root>
</template>
