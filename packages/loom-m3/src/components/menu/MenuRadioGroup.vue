<script lang="ts">
import type { DropdownMenuRadioGroupProps as RootProps, DropdownMenuRadioGroupEmits } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface MenuRadioGroupProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DropdownMenuRadioGroup as Root, useForwardPropsEmits } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuStack } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<MenuRadioGroupProps>()
const emit = defineEmits<DropdownMenuRadioGroupEmits>()
const forwarded = useForwardPropsEmits(props, emit)
</script>

<template>
  <Root v-slot="slotProps" v-bind="forwarded" data-slot="menu-radio-group" :class="cn(menuStack, className)">
    <slot v-bind="slotProps" />
  </Root>
</template>
