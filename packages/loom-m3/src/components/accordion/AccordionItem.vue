<script lang="ts">
import type { AccordionItemProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface AccordionItemProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { AccordionItem as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<AccordionItemProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-slot="slotProps" v-bind="forwarded" data-slot="accordion-item" :class="cn(className)">
    <slot v-bind="slotProps" />
  </Root>
</template>
