<script lang="ts">
import type { DialogCloseProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface DialogCloseProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DialogClose as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<DialogCloseProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="dialog-close" :class="cn(className)">
    <slot />
  </Root>
</template>
