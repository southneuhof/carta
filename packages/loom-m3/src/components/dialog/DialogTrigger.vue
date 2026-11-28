<script lang="ts">
import type { DialogTriggerProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface DialogTriggerProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DialogTrigger as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<DialogTriggerProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="dialog-trigger" :class="cn(className)">
    <slot />
  </Root>
</template>
