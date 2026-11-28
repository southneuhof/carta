<script lang="ts">
import type { DialogDescriptionProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface DialogDescriptionProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DialogDescription as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<DialogDescriptionProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="dialog-description" :class="cn('m3-body-medium text-on-surface-variant', className)">
    <slot />
  </Root>
</template>
