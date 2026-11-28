<script lang="ts">
import { cn, type ClassValue } from '../../lib/cn'

export interface SearchBarProps {
  placeholder?: string
  clearable?: boolean
  disabled?: boolean
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { useAttrs, useTemplateRef } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SearchBarProps>(), {
  placeholder: 'Search',
  clearable: true,
})
const modelValue = defineModel<string>({ default: '' })
const emit = defineEmits<{ submit: [value: string]; clear: [] }>()
const input = useTemplateRef('input')
const attrs = useAttrs()

function inputAttrs() {
  const { class: _class, style: _style, ...attributes } = attrs
  return attributes
}

function submitOnEnter(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.defaultPrevented || props.disabled) return
  event.preventDefault()
  emit('submit', modelValue.value)
}

function clear() {
  modelValue.value = ''
  input.value?.focus()
  emit('clear')
}
</script>

<template>
  <div
    role="search"
    data-slot="search-bar"
    :class="cn(
      'flex h-14 w-full items-center gap-4 rounded-full bg-surface-container-high px-4 text-on-surface focus-within:outline focus-within:outline-2 focus-within:outline-primary',
      disabled && 'opacity-38',
      props.class,
      $attrs.class as ClassValue,
    )"
    :style="$attrs.style"
  >
    <span data-slot="search-bar-leading" aria-hidden="true" class="inline-flex size-6 shrink-0 text-on-surface [&>svg]:size-6">
      <slot name="leading">
        <svg data-slot="search-bar-search" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M380-320q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l224 224q11 11 11 28t-11 28q-11 11-28 11t-28-11L532-372q-30 24-69 38t-83 14Zm0-80q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z" /></svg>
      </slot>
    </span>
    <input
      ref="input"
      v-model="modelValue"
      type="search"
      v-bind="inputAttrs()"
      :aria-label="ariaLabel ?? ($attrs['aria-labelledby'] == null ? 'Search' : undefined)"
      :placeholder="placeholder"
      :disabled="disabled"
      data-slot="search-bar-input"
      class="min-w-0 flex-1 bg-transparent text-on-surface outline-none m3-body-large placeholder:text-on-surface-variant [&::-webkit-search-cancel-button]:hidden"
      @keydown="submitOnEnter"
    >
    <button
      v-if="clearable && modelValue"
      type="button"
      aria-label="Clear search"
      :disabled="disabled"
      data-slot="search-bar-clear"
      class="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant m3-state-layer m3-focus-ring enabled:cursor-pointer [&>svg]:size-6"
      @click="clear"
    >
      <slot name="clear-icon">
        <svg data-slot="search-bar-clear-icon" width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z" /></svg>
      </slot>
    </button>
    <span v-if="$slots.trailing" data-slot="search-bar-trailing" class="inline-flex shrink-0 items-center text-on-surface-variant [&>svg]:size-6">
      <slot name="trailing" />
    </span>
  </div>
</template>
