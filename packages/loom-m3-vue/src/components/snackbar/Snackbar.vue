<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface SnackbarProps {
  message?: string
  actionLabel?: string
  closable?: boolean
  duration?: number
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { useRipple } from '../../lib/useRipple'

const props = withDefaults(defineProps<SnackbarProps>(), { duration: 4000 })
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ action: []; close: [] }>()

onMounted(() => {
  watch([open, () => props.duration], ([visible, duration], _, onCleanup) => {
    if (!visible || duration <= 0) return
    const timer = window.setTimeout(() => { open.value = false }, duration)
    onCleanup(() => window.clearTimeout(timer))
  }, { immediate: true })
})

function onAction() {
  open.value = false
  emit('action')
}

function onClose() {
  open.value = false
  emit('close')
}

useRipple()
</script>

<template>
  <div
    v-if="open"
    role="status"
    aria-live="polite"
    data-slot="snackbar"
    :class="cn(props.class)"
  >
    <div data-slot="snackbar-message">
      <slot>{{ message }}</slot>
    </div>
    <button
      v-if="actionLabel || $slots.action"
      type="button"
      data-slot="snackbar-action"
      @click="onAction"
    >
      <slot name="action">{{ actionLabel }}</slot>
    </button>
    <button
      v-if="closable"
      type="button"
      aria-label="Dismiss notification"
      data-slot="snackbar-close"
      @click="onClose"
    >
      <slot name="close-icon">
        <svg data-slot="snackbar-close-icon" width="20" height="20" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z" /></svg>
      </slot>
    </button>
  </div>
</template>
