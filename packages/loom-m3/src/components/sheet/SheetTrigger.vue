<script lang="ts">
import type { DialogTriggerProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface SheetTriggerProps extends DialogTriggerProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DialogTrigger as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<SheetTriggerProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="sheet-trigger" :class="cn(className)">
    <slot />
  </Root>
</template>
