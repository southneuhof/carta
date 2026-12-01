<script lang="ts">
import type { ChipVariant, ClassValue } from '@southneuhof/loom-m3-core'

export interface ChipProps {
  variant?: ChipVariant
  elevated?: boolean
  value?: string
  removable?: boolean
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { resolveActionAttributes, resolveToggleAttributes } from '@southneuhof/loom-m3-core/contracts'
import { check, close } from '@southneuhof/loom-m3-core/icons'
import { computed, inject, useSlots } from 'vue'
import type { FunctionalComponent } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { chipGroupContext } from './context'
import { useRipple } from '../../lib/useRipple'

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
const action = computed(() => ({
  ...resolveActionAttributes({ disabled: isDisabled.value }).attributes,
  ...resolveToggleAttributes({
    nativeButton: false,
    selected: isSelected.value,
    ariaPressed: toggleVariant.value || groupSelection.value !== 'none' ? isSelected.value : undefined,
  }).attributes,
}))
const showCheck = computed(() => props.variant === 'filter' && isSelected.value)
const fieldChildren: FunctionalComponent = (_, { slots }) => slots.default?.()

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
    selected.value = resolveToggleAttributes({ selected: selected.value }).nextSelected
  }
  emit('click', event)
}

useRipple()
</script>

<template>
  <component
    :is="removable ? 'div' : fieldChildren"
    :data-slot="removable ? 'chip-field' : undefined"
    :class="removable ? cn(props.class) : undefined"
  >
    <button
      v-bind="{ ...$attrs, ...action }"
      data-slot="chip"
      :data-variant="variant"
      :data-elevated="elevated || undefined"
      :data-state="isSelected ? 'checked' : 'unchecked'"
      :class="removable ? undefined : cn(props.class)"
      @click="handleClick"
    >
      <span v-if="showCheck" data-slot="chip-selected-icon" aria-hidden="true">
        <slot name="selected-icon">
          <svg v-bind="check.svg" data-slot="chip-check" width="18" height="18">
            <path v-bind="check.path" data-slot="chip-check-glyph" />
          </svg>
        </slot>
      </span>
      <span v-else-if="slots.leading" data-slot="chip-leading" aria-hidden="true">
        <slot name="leading" />
      </span>
      <span data-slot="chip-label"><slot /></span>
      <span v-if="slots.trailing" data-slot="chip-trailing" aria-hidden="true">
        <slot name="trailing" />
      </span>
    </button>
    <button
      v-if="removable"
      type="button"
      data-slot="chip-remove"
      aria-label="Remove"
      :disabled="isDisabled"
      :data-disabled="isDisabled || undefined"
      @click.stop="emit('remove', $event)"
    >
      <slot name="remove-icon">
        <svg v-bind="close.svg" data-slot="chip-close" width="18" height="18" aria-hidden="true">
          <path v-bind="close.path" data-slot="chip-close-glyph" />
        </svg>
      </slot>
    </button>
  </component>
</template>
