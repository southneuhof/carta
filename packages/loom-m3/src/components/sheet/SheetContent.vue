<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface SheetContentProps {
  side?: 'left' | 'right' | 'bottom'
  closeOnOutsideClick?: boolean
  closeOnEscape?: boolean
  showDragHandle?: boolean
  showClose?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DialogContent as Content, DialogOverlay, DialogPortal } from 'reka-ui'
import { cn } from '../../lib/cn'
import SheetClose from './SheetClose.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SheetContentProps>(), {
  side: 'right',
  closeOnOutsideClick: true,
  closeOnEscape: true,
  showDragHandle: undefined,
  showClose: undefined,
})

const layouts = {
  left: 'fixed inset-y-0 left-0 z-50 flex w-[min(100vw-3rem,25rem)] flex-col rounded-e-m3-lg bg-surface-container-low text-on-surface shadow-elevation-1 outline-none',
  right: 'fixed inset-y-0 right-0 z-50 flex w-[min(100vw-3rem,25rem)] flex-col rounded-s-m3-lg bg-surface-container-low text-on-surface shadow-elevation-1 outline-none',
  bottom: 'fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full max-w-160 max-h-[90dvh] flex-col rounded-t-m3-xl bg-surface-container-low text-on-surface shadow-elevation-1 outline-none',
}

function onOutside(event: Event) {
  if (!props.closeOnOutsideClick) event.preventDefault()
}

function onEscape(event: KeyboardEvent) {
  if (!props.closeOnEscape) event.preventDefault()
}
</script>

<template>
  <DialogPortal>
    <DialogOverlay data-slot="sheet-overlay" class="fixed inset-0 z-50 bg-scrim/32" />
    <Content
      v-bind="$attrs"
      data-slot="sheet-content"
      :data-side="side"
      :class="cn(layouts[side], props.class)"
      @pointer-down-outside="onOutside"
      @interact-outside="onOutside"
      @escape-key-down="onEscape"
    >
      <div
        v-if="side === 'bottom' && (showDragHandle ?? true)"
        data-slot="sheet-handle"
        aria-hidden="true"
        class="mx-auto mt-4 mb-2 h-1 w-8 shrink-0 rounded-m3-full bg-on-surface-variant/40"
      />
      <slot />
      <SheetClose
        v-if="showClose ?? (side !== 'bottom')"
        v-bind="{ 'aria-label': 'Close' }"
        class="absolute right-4 top-4 inline-flex size-10 items-center justify-center rounded-full text-on-surface-variant m3-state-layer m3-focus-ring m3-touch-target cursor-pointer"
      >
        <slot name="close-icon">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="size-6">
            <path d="m12 13.4l-4.9 4.9q-.275.275-.7.275t-.7-.275t-.275-.7t.275-.7l4.9-4.9l-4.9-4.9q-.275-.275-.275-.7t.275-.7t.7-.275t.7.275l4.9 4.9l4.9-4.9q.275-.275.7-.275t.7.275t.275.7t-.275.7L13.4 12l4.9 4.9q.275.275.275.7t-.275.7t-.7.275t-.7-.275z" />
          </svg>
        </slot>
      </SheetClose>
    </Content>
  </DialogPortal>
</template>
