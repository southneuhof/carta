<script lang="ts">
import type { DialogCloseProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface SheetCloseProps extends DialogCloseProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DialogClose as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<SheetCloseProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="sheet-close" :class="cn(className)">
    <slot />
  </Root>
</template>
