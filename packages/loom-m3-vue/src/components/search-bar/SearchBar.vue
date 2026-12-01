<script lang="ts">
import { cn, type ClassValue } from '@southneuhof/loom-m3-core/tailwind'

export interface SearchBarProps {
  placeholder?: string
  clearable?: boolean
  disabled?: boolean
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { clearSearchInput } from '@southneuhof/loom-m3-core/dom/search-bar'
import { close, search } from '@southneuhof/loom-m3-core/icons'
import { useAttrs, useTemplateRef } from 'vue'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SearchBarProps>(), {
  placeholder: 'Search',
  clearable: true,
})
const modelValue = defineModel<string>({ default: '' })
const emit = defineEmits<{ submit: [value: string]; clear: [] }>()
const input = useTemplateRef<HTMLInputElement>('input')
const attrs = useAttrs()

function inputAttrs() {
  const { class: _class, style: _style, ...attributes } = attrs
  return attributes
}

function inputLabel() {
  const label = attrs['aria-label']
  return props.ariaLabel
    ?? (typeof label === 'string' ? label : undefined)
    ?? (attrs['aria-labelledby'] == null ? 'Search' : undefined)
}

function submitOnEnter(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.defaultPrevented || props.disabled) return
  event.preventDefault()
  emit('submit', modelValue.value)
}

function clear() {
  if (input.value && clearSearchInput(input.value)) emit('clear')
}

useRipple()
</script>

<template>
  <div
    role="search"
    data-slot="search-bar"
    :data-disabled="disabled || undefined"
    :class="cn(props.class)"
    :style="$attrs.style"
  >
    <span data-slot="search-bar-leading" aria-hidden="true">
      <slot name="leading">
        <svg v-bind="search.svg" data-slot="search-bar-search" width="24" height="24" aria-hidden="true"><path v-bind="search.path" /></svg>
      </slot>
    </span>
    <input
      ref="input"
      v-model="modelValue"
      type="search"
      v-bind="inputAttrs()"
      :aria-label="inputLabel()"
      :placeholder="placeholder"
      :disabled="disabled"
      data-slot="search-bar-input"
      @keydown="submitOnEnter"
    >
    <button
      v-if="clearable"
      type="button"
      aria-label="Clear search"
      :disabled="disabled"
      data-slot="search-bar-clear"
      @click="clear"
    >
      <slot name="clear-icon">
        <svg v-bind="close.svg" data-slot="search-bar-clear-icon" width="24" height="24" aria-hidden="true"><path v-bind="close.path" /></svg>
      </slot>
    </button>
    <span v-if="$slots.trailing" data-slot="search-bar-trailing">
      <slot name="trailing" />
    </span>
  </div>
</template>
