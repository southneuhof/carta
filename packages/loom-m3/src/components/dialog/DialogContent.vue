<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface DialogContentProps {
  variant?: 'basic' | 'fullscreen'
  teleport?: boolean | string | HTMLElement
  closeOnOutsideClick?: boolean
  closeOnEscape?: boolean
  showClose?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DialogContent as Content, DialogOverlay, DialogPortal } from 'reka-ui'
import { mergeProps } from 'vue'
import { cn } from '../../lib/cn'
import DialogClose from './DialogClose.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DialogContentProps>(), {
  variant: 'basic',
  teleport: true,
  closeOnOutsideClick: true,
  closeOnEscape: true,
  showClose: false,
})

const layouts = {
  basic: 'fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 flex w-[calc(100vw-3rem)] min-w-70 max-w-140 max-h-[calc(100dvh-3rem)] flex-col gap-4 overflow-auto rounded-m3-xl bg-surface-container-high p-(--m3-dialog-inset) text-on-surface shadow-elevation-3 outline-none pointer-events-auto m3-dialog-motion',
  fullscreen: 'fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-auto rounded-m3-none bg-surface text-on-surface outline-none',
}

function syncMotionGeometry(event: AnimationEvent) {
  const { currentTarget: panel, target, animationName } = event
  if (!(panel instanceof HTMLElement) || target !== panel) return
  if (animationName !== 'm3-dialog-slide-in' && animationName !== 'm3-dialog-slide-out') return

  const { borderRadius, zIndex } = getComputedStyle(panel)
  panel.style.setProperty('--m3-dialog-reveal-radius', borderRadius)
  panel.parentElement?.style.setProperty('--m3-dialog-shadow-layer', zIndex)
}

function onOutside(event: Event) {
  if (!props.closeOnOutsideClick) event.preventDefault()
}

function onEscape(event: KeyboardEvent) {
  if (!props.closeOnEscape) event.preventDefault()
}
</script>

<template>
  <DialogPortal :disabled="teleport === false" :to="typeof teleport === 'boolean' ? undefined : teleport">
    <DialogOverlay
      data-slot="dialog-overlay"
      :class="cn('fixed inset-0 z-50 bg-scrim/32', variant === 'basic' && 'm3-scrim-motion')"
    />
    <div class="m3-dialog-shadow contents">
      <Content
        v-bind="mergeProps($attrs, { onAnimationstart: syncMotionGeometry })"
        data-slot="dialog-content"
        :data-variant="variant"
        :data-show-close="showClose || undefined"
        :class="cn(layouts[variant], props.class)"
        @pointer-down-outside="onOutside"
        @interact-outside="onOutside"
        @escape-key-down="onEscape"
      >
        <div v-if="$slots.icon" data-slot="dialog-icon" class="mx-auto inline-flex size-6 items-center justify-center text-secondary [&>svg]:size-6">
          <slot name="icon" />
        </div>
        <slot />
        <DialogClose
          v-if="showClose"
          v-bind="{ 'aria-label': 'Close' }"
          data-dialog-dismiss
          class="order-first inline-flex shrink-0 self-end items-center justify-center rounded-full text-on-surface-variant m3-state-layer m3-focus-ring m3-touch-target cursor-pointer"
        >
          <slot name="close-icon">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="size-6">
              <path d="m12 13.4l-4.9 4.9q-.275.275-.7.275t-.7-.275t-.275-.7t.275-.7l4.9-4.9l-4.9-4.9q-.275-.275-.275-.7t.275-.7t.7-.275t.7.275l4.9 4.9l4.9-4.9q.275-.275.7-.275t.7.275t.275.7t-.275.7L13.4 12l4.9 4.9q.275.275.275.7t-.275.7t-.7.275t-.7-.275z" />
            </svg>
          </slot>
        </DialogClose>
      </Content>
    </div>
  </DialogPortal>
</template>

<style scoped>
[data-variant='basic'] {
  --m3-dialog-inset: calc(var(--spacing) * 6);
}

[data-show-close] {
  --m3-dialog-close-size: calc(var(--spacing) * 10);
  --m3-dialog-close-inset: calc(var(--spacing) * 4);
  --m3-dialog-header-clearance: calc(var(--m3-dialog-close-size) + var(--m3-dialog-close-inset) - var(--m3-dialog-inset, 0px));
}

[data-show-close] > :deep([data-dialog-dismiss]) {
  inline-size: var(--m3-dialog-close-size);
  block-size: var(--m3-dialog-close-size);
}

[data-show-close] > :deep([data-slot='dialog-header']:not(.sr-only)) {
  min-block-size: var(--m3-dialog-header-clearance);
  padding-inline-end: calc(var(--m3-dialog-header-clearance) + var(--spacing) * 2);
}

[data-show-close]:has(> [data-slot='dialog-header']:not(.sr-only)) > :deep([data-dialog-dismiss]) {
  position: absolute;
  inset-block-start: var(--m3-dialog-close-inset);
  inset-inline-end: var(--m3-dialog-close-inset);
}
</style>
