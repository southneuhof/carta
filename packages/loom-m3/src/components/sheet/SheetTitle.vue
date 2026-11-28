<script lang="ts">
import type { DialogTitleProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface SheetTitleProps extends DialogTitleProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DialogTitle as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<SheetTitleProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="sheet-title" :class="cn('m3-title-large text-on-surface', className)">
    <slot />
  </Root>
</template>
