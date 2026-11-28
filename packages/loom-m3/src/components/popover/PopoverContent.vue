<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface PopoverContentProps {
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'right' | 'bottom' | 'left'
  sideOffset?: number
  matchWidth?: boolean
  vibrant?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { PopoverContent as Content, PopoverPortal } from 'reka-ui'
import { mergeProps } from 'vue'
import { cn } from '../../lib/cn'
import { menuSurface, setMenuItemMotionPositions } from '../../lib/menu-classes'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<PopoverContentProps>(), {
  align: 'center',
  side: 'bottom',
  sideOffset: 8,
  matchWidth: false,
  vibrant: false,
})
</script>

<template>
  <PopoverPortal>
    <Content
      v-bind="mergeProps($attrs, { onAnimationstart: setMenuItemMotionPositions })"
      :align="align"
      :side="side"
      :side-offset="sideOffset"
      data-slot="popover-content"
      :class="cn(
        'z-50 rounded-m3-lg p-4 shadow-elevation-2 outline-none m3-menu-motion',
        menuSurface(vibrant),
        matchWidth && 'w-[var(--reka-popover-trigger-width)]',
        props.class,
      )"
    >
      <slot />
    </Content>
  </PopoverPortal>
</template>
