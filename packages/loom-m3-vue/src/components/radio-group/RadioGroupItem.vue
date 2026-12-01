<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface RadioGroupItemProps {
  value: string
  disabled?: boolean
  error?: boolean
  id?: string
  label?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Radio } from '@ui-sdk/vue/radio'
import { computed, inject, useId } from 'vue'
import type { FunctionalComponent } from 'vue'
import { radioGroupContext } from './context'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = defineProps<RadioGroupItemProps>()
const slots = defineSlots<{ default?: () => unknown }>()
const group = inject(radioGroupContext)
const uid = useId()
const radioId = computed(() => props.id ?? `radio-${uid}`)
const hasLabel = computed(() => Boolean(props.label || slots.default))
const fieldChildren: FunctionalComponent = (_, { slots }) => slots.default?.()

function handleKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return
  const perpendicular = group?.orientation.value === 'horizontal'
    ? event.key === 'ArrowUp' || event.key === 'ArrowDown'
    : event.key === 'ArrowLeft' || event.key === 'ArrowRight'
  if (perpendicular || event.key === 'Enter') {
    event.preventDefault()
    return
  }
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

  const first = event.key === 'Home' || event.key === 'PageUp'
  if (!first && event.key !== 'End' && event.key !== 'PageDown') return
  const control = event.currentTarget
  if (!(control instanceof HTMLElement)) return
  const root = control.closest('[role="radiogroup"]')
  if (!root) return

  event.preventDefault()
  const radios = Array.from(root.querySelectorAll<HTMLElement>('[role="radio"]:not(:disabled):not([aria-disabled="true"])'))
    .filter(radio => radio.closest('[role="radiogroup"]') === root)
  const target = first ? radios[0] : radios.at(-1)
  target?.focus()
}

useRipple()
</script>

<template>
  <component :is="hasLabel ? 'div' : fieldChildren" :data-slot="hasLabel ? 'radio-group-field' : undefined">
    <Radio
      v-bind="{ ...$attrs, ...(error ? { 'aria-invalid': true } : {}) }"
      :id="radioId"
      :value="value"
      :disabled="disabled || group?.disabled.value"
      data-slot="radio-group-item"
      :data-invalid="error || undefined"
      :class="cn(props.class)"
      @keydown="handleKeydown"
    >
      <template #render="{ props: controlProps, state }">
        <button v-bind="controlProps" data-slot="radio-group-item" :data-state="state.checked ? 'checked' : 'unchecked'">
          <span data-slot="radio-group-ring" aria-hidden="true">
            <span data-slot="radio-group-indicator" />
          </span>
        </button>
      </template>
    </Radio>
    <label v-if="hasLabel" :for="radioId" data-slot="radio-group-label">
      <slot>{{ label }}</slot>
    </label>
  </component>
</template>
