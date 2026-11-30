<script lang="ts">
import type { Alignment, ClassValue, Side, TooltipVariant } from '@southneuhof/loom-m3-core'

export interface TooltipContentProps {
  variant?: TooltipVariant
  side?: Side
  align?: Alignment
  sideOffset?: number
  alignOffset?: number
  collisionPadding?: number | Partial<Record<Side, number>>
  arrowPadding?: number
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core'
import { TooltipContent as Content } from '@ui-sdk/vue/tooltip'
import { computed, inject } from 'vue'
import { floatingHostAttrs } from '../../lib/floating'
import FloatingSurface from '../../lib/FloatingSurface.vue'
import { tooltipContext, tooltipProvider } from './context'

defineOptions({ inheritAttrs: false })

const props = defineProps<TooltipContentProps>()
const provider = inject(tooltipProvider, undefined)
const tooltip = inject(tooltipContext, undefined)
const content = computed(() => provider?.props.content)
const variantName = computed(() => props.variant ?? content.value?.variant ?? 'plain')
const padding = computed(() => {
  const value = props.collisionPadding ?? content.value?.collisionPadding
  return typeof value === 'object' ? Math.max(0, ...Object.values(value)) : value
})
</script>

<template>
  <Content
    v-bind="{ 'data-slot': 'tooltip-content', ...floatingHostAttrs($attrs) }"
    data-menu-shadow
    :anchor="tooltip?.reference.value"
    :data-state="tooltip?.state.value"
    :side="side ?? content?.side ?? 'top'"
    :align="align ?? content?.align"
    :side-offset="sideOffset ?? content?.sideOffset ?? 6"
    :align-offset="alignOffset ?? content?.alignOffset"
    :collision-padding="padding"
    :arrow-padding="arrowPadding ?? content?.arrowPadding"
    :aria-label="ariaLabel ?? content?.ariaLabel"
    :data-variant="variantName"
  >
    <FloatingSurface v-bind="{ style: $attrs.style }" :class="cn(content?.class, props.class)">
      <template v-if="variantName === 'rich'">
        <div v-if="$slots.title" data-slot="tooltip-title"><slot name="title" /></div>
        <div data-slot="tooltip-body"><slot /></div>
        <div v-if="$slots.actions" data-slot="tooltip-actions"><slot name="actions" /></div>
      </template>
      <slot v-else />
    </FloatingSurface>
  </Content>
</template>
