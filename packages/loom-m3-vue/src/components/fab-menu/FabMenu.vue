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
import { add, close } from '@southneuhof/loom-m3-core/icons'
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
          <svg v-bind="add.svg" data-slot="fab-menu-add" width="24" height="24" aria-hidden="true"><path v-bind="add.path" /></svg>
        </slot>
      </span>
      <span data-fab-icon="close" aria-hidden="true">
        <slot name="close-icon">
          <svg v-bind="close.svg" data-slot="fab-menu-close" width="24" height="24" aria-hidden="true"><path v-bind="close.path" /></svg>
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
