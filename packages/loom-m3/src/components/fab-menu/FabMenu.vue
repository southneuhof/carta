<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface FabMenuProps {
  color?: 'primary' | 'secondary' | 'tertiary'
  ariaLabel?: string
  closeAriaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { onMounted, onUnmounted, provide, useId, useTemplateRef } from 'vue'
import { cn } from '../../lib/cn'
import { fabMenuContext } from './context'

const props = withDefaults(defineProps<FabMenuProps>(), {
  color: 'primary',
  ariaLabel: 'Actions',
  closeAriaLabel: 'Close actions',
})
const open = defineModel<boolean>('open', { default: false })
const root = useTemplateRef('root')
const trigger = useTemplateRef('trigger')
const listId = useId()
const colors = {
  primary: { closed: 'bg-primary-container text-on-primary-container', open: 'bg-primary text-on-primary' },
  secondary: { closed: 'bg-secondary-container text-on-secondary-container', open: 'bg-secondary text-on-secondary' },
  tertiary: { closed: 'bg-tertiary-container text-on-tertiary-container', open: 'bg-tertiary text-on-tertiary' },
}

function toggle() {
  open.value = !open.value
  if (open.value) trigger.value?.focus()
}

function closeAndFocus() {
  open.value = false
  trigger.value?.focus()
}

function onEscape(event: KeyboardEvent) {
  if (!open.value) return
  event.preventDefault()
  event.stopPropagation()
  closeAndFocus()
}

function onOutsideClick(event: MouseEvent) {
  if (open.value && root.value && !event.composedPath().includes(root.value)) open.value = false
}

onMounted(() => document.addEventListener('click', onOutsideClick, true))
onUnmounted(() => document.removeEventListener('click', onOutsideClick, true))
provide(fabMenuContext, closeAndFocus)
</script>

<template>
  <div
    ref="root"
    data-slot="fab-menu"
    :data-state="open ? 'open' : 'closed'"
    :class="cn('relative inline-flex', props.class)"
    @keydown.esc="onEscape"
  >
    <button
      ref="trigger"
      type="button"
      data-slot="fab-menu-trigger"
      :data-state="open ? 'open' : 'closed'"
      :aria-label="open ? closeAriaLabel : ariaLabel"
      :aria-expanded="open"
      :aria-controls="listId"
      :class="cn(
        'inline-flex size-14 items-center justify-center shadow-elevation-3 hover:shadow-elevation-4 m3-state-layer m3-focus-ring cursor-pointer [&>svg]:size-6',
        'transition-[border-radius] duration-(--md-sys-motion-spring-fast-spatial-duration) ease-m3-fast-spatial',
        open ? 'rounded-[calc(min(56px,56px)/2)]' : 'rounded-[16px]',
        colors[color][open ? 'open' : 'closed'],
      )"
      @click="toggle"
    >
      <slot v-if="open" name="close-icon">
        <svg data-slot="fab-menu-close" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z" /></svg>
      </slot>
      <slot v-else name="icon">
        <svg data-slot="fab-menu-add" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M440-440H240q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h200v-200q0-17 11.5-28.5T480-760q17 0 28.5 11.5T520-720v200h200q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H520v200q0 17-11.5 28.5T480-200q-17 0-28.5-11.5T440-240v-200Z" /></svg>
      </slot>
    </button>
    <div
      v-show="open"
      :id="listId"
      role="group"
      :aria-label="ariaLabel"
      data-slot="fab-menu-list"
      class="absolute bottom-full end-0 z-10 mb-2 flex flex-col items-end gap-2"
    >
      <slot />
    </div>
  </div>
</template>
