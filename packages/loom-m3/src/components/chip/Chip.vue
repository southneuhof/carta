<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface ChipProps {
  variant?: 'assist' | 'filter' | 'input' | 'suggestion'
  elevated?: boolean
  value?: string
  removable?: boolean
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { computed, inject, useSlots } from 'vue'
import { cn } from '../../lib/cn'
import { FieldChildren, fastEffects } from '../../lib/field-classes'
import { chipGroupContext } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ChipProps>(), { variant: 'assist' })
const selected = defineModel<boolean>('selected', { default: false })
const emit = defineEmits<{ click: [event: MouseEvent]; remove: [event: MouseEvent] }>()
const slots = useSlots()
const group = inject(chipGroupContext, undefined)
const groupSelection = computed(() => props.value === undefined ? 'none' : group?.selection.value ?? 'none')
const isDisabled = computed(() => props.disabled || group?.disabled.value)
const toggleVariant = computed(() => props.variant === 'filter' || props.variant === 'input')
const isSelected = computed(() => {
  const value = group?.modelValue.value
  if (groupSelection.value === 'multiple') return Array.isArray(value) && props.value !== undefined && value.includes(props.value)
  if (groupSelection.value === 'single') return value === props.value
  return selected.value
})
const showCheck = computed(() => props.variant === 'filter' && isSelected.value)
const surface = computed(() => cn(
  'h-8 rounded-m3-sm border transition-colors',
  fastEffects,
  toggleVariant.value && isSelected.value
    ? 'border-transparent bg-secondary-container text-on-secondary-container'
    : props.elevated
      ? 'border-transparent bg-surface-container-low text-on-surface shadow-elevation-1'
      : 'border-outline-variant bg-transparent text-on-surface-variant',
  isDisabled.value && 'opacity-38',
  props.class,
))

function handleClick(event: MouseEvent) {
  if (group && props.value !== undefined && groupSelection.value !== 'none') {
    if (groupSelection.value === 'multiple') {
      const values = group.modelValue.value
      const current = Array.isArray(values) ? values : []
      group.modelValue.value = isSelected.value ? current.filter(value => value !== props.value) : [...current, props.value]
    } else {
      group.modelValue.value = isSelected.value ? undefined : props.value
    }
  } else if (toggleVariant.value) {
    selected.value = !selected.value
  }
  emit('click', event)
}
</script>

<template>
  <component
    :is="removable ? 'div' : FieldChildren"
    v-bind="removable ? { 'data-slot': 'chip-field', class: cn('inline-flex items-center', surface) } : {}"
  >
    <button
      v-bind="$attrs"
      type="button"
      data-slot="chip"
      :data-variant="variant"
      :data-state="isSelected ? 'checked' : 'unchecked'"
      :aria-pressed="toggleVariant || groupSelection !== 'none' ? isSelected : undefined"
      :disabled="isDisabled"
      :class="cn(
        'inline-flex items-center gap-2 px-4 m3-label-large m3-state-layer m3-focus-ring m3-touch-target enabled:cursor-pointer',
        removable ? 'h-full rounded-s-[7px] pe-2' : surface,
        (showCheck || slots.leading) && 'ps-2',
        slots.trailing && 'pe-2',
      )"
      @click="handleClick"
    >
      <span v-if="showCheck" data-slot="chip-selected-icon" aria-hidden="true" class="inline-flex shrink-0 [&>svg]:size-[18px]">
        <slot name="selected-icon">
          <svg data-slot="chip-check" viewBox="0 -960 960 960" width="18" height="18" fill="currentColor">
            <path data-slot="chip-check-glyph" d="m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z" />
          </svg>
        </slot>
      </span>
      <span v-else-if="slots.leading" data-slot="chip-leading" aria-hidden="true" class="inline-flex shrink-0 [&>svg]:size-[18px]">
        <slot name="leading" />
      </span>
      <span data-slot="chip-label"><slot /></span>
      <span v-if="slots.trailing" data-slot="chip-trailing" aria-hidden="true" class="inline-flex shrink-0 [&>svg]:size-[18px]">
        <slot name="trailing" />
      </span>
    </button>
    <button
      v-if="removable"
      type="button"
      data-slot="chip-remove"
      aria-label="Remove"
      :disabled="isDisabled"
      class="z-10 inline-flex h-full shrink-0 items-center rounded-e-[7px] pe-2 text-inherit m3-state-layer m3-focus-ring enabled:cursor-pointer [&>svg]:size-[18px]"
      @click.stop="emit('remove', $event)"
    >
      <slot name="remove-icon">
        <svg data-slot="chip-close" viewBox="0 -960 960 960" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path data-slot="chip-close-glyph" d="M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z" />
        </svg>
      </slot>
    </button>
  </component>
</template>
