<script lang="ts">
import type { DialogTitleProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface DialogTitleProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DialogTitle as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<DialogTitleProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="dialog-title" :class="cn('m3-headline-small text-on-surface', className)">
    <slot />
  </Root>
</template>
