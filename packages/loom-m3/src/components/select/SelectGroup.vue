<script lang="ts">
import type { SelectGroupProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface SelectGroupProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { SelectGroup, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuGroup } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<SelectGroupProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <SelectGroup v-bind="forwarded" data-slot="select-group" :class="cn(menuGroup, className)">
    <slot />
  </SelectGroup>
</template>
