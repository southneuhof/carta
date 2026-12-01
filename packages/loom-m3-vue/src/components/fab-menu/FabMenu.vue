<script lang="ts">
import type { ClassValue, FabMenuColor } from '@southneuhof/loom-m3-core'

export interface FabMenuProps {
  color?: FabMenuColor
  ariaLabel?: string
  closeAriaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { onMounted, onUnmounted, provide, useId, useTemplateRef } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { fabMenuContext } from './context'
import { useRipple } from '../../lib/useRipple'

const props = withDefaults(defineProps<FabMenuProps>(), {
  color: 'primary',
  ariaLabel: 'Actions',
  closeAriaLabel: 'Close actions',
})
const open = defineModel<boolean>('open', { default: false })
const root = useTemplateRef('root')
const trigger = useTemplateRef('trigger')
const listId = useId()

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

useRipple()
</script>

<template>
  <div
    ref="root"
    data-slot="fab-menu"
    :data-state="open ? 'open' : 'closed'"
    :data-color="color"
    :class="cn(props.class)"
    @keydown.esc="onEscape"
  >
    <button
      ref="trigger"
      type="button"
      data-slot="fab-menu-trigger" data-m3-action="fab-menu-trigger"
      :data-state="open ? 'open' : 'closed'"
      :aria-label="open ? closeAriaLabel : ariaLabel"
      :aria-expanded="open"
      :aria-controls="listId"
      @click="toggle"
    >
      <span data-fab-icon="add" aria-hidden="true">
        <slot name="icon">
          <svg data-slot="fab-menu-add" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M440-440H240q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h200v-200q0-17 11.5-28.5T480-760q17 0 28.5 11.5T520-720v200h200q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H520v200q0 17-11.5 28.5T480-200q-17 0-28.5-11.5T440-240v-200Z" /></svg>
        </slot>
      </span>
      <span data-fab-icon="close" aria-hidden="true">
        <slot name="close-icon">
          <svg data-slot="fab-menu-close" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z" /></svg>
        </slot>
      </span>
    </button>
    <div
      :hidden="!open"
      :id="listId"
      role="group"
      :aria-label="ariaLabel"
      data-slot="fab-menu-list"
    >
      <slot />
    </div>
  </div>
</template>
