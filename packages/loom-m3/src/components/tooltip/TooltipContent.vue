<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface TooltipContentProps {
  variant?: 'plain' | 'rich'
  side?: 'top' | 'right' | 'bottom' | 'left'
  sideOffset?: number
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { TooltipContent as Content, TooltipPortal } from 'reka-ui'
import { cn } from '../../lib/cn'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TooltipContentProps>(), {
  variant: 'plain',
  side: 'top',
  sideOffset: 6,
})

const variants = {
  plain: 'z-50 max-w-50 rounded-m3-xs bg-inverse-surface px-2 py-1 m3-body-small text-inverse-on-surface',
  rich: 'z-50 flex max-w-78 flex-col gap-2 rounded-m3-md border border-outline-variant/40 bg-surface-container p-4 text-on-surface-variant shadow-elevation-2',
}
</script>

<template>
  <TooltipPortal>
    <Content
      v-bind="$attrs"
      :side="side"
      :side-offset="sideOffset"
      data-slot="tooltip-content"
      :data-variant="variant"
      :class="cn(variants[variant], props.class)"
    >
      <template v-if="variant === 'rich'">
        <div v-if="$slots.title" data-slot="tooltip-title" class="m3-title-small text-on-surface-variant">
          <slot name="title" />
        </div>
        <div data-slot="tooltip-body" class="m3-body-medium"><slot /></div>
        <div v-if="$slots.actions" data-slot="tooltip-actions" class="flex items-center gap-2 pt-1">
          <slot name="actions" />
        </div>
      </template>
      <slot v-else />
    </Content>
  </TooltipPortal>
</template>
