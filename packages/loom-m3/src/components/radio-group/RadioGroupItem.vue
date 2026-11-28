<script lang="ts">
import type { ClassValue } from '../../lib/cn'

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
import { injectRadioGroupRootContext, RadioGroupIndicator, RadioGroupItem } from 'reka-ui'
import { computed, useId } from 'vue'
import { cn } from '../../lib/cn'
import { FieldChildren, fastEffects, fastSpatial } from '../../lib/field-classes'

defineOptions({ inheritAttrs: false })

const props = defineProps<RadioGroupItemProps>()
const slots = defineSlots<{ default?: () => unknown }>()
const root = injectRadioGroupRootContext()
const uid = useId()
const radioId = computed(() => props.id ?? `radio-${uid}`)
const hasLabel = computed(() => Boolean(props.label || slots.default))
const isDisabled = computed(() => props.disabled || root.disabled.value)
</script>

<template>
  <component
    :is="hasLabel ? 'div' : FieldChildren"
    v-bind="hasLabel ? { 'data-slot': 'radio-group-field', class: 'inline-flex w-fit items-center gap-2' } : {}"
  >
    <RadioGroupItem
      v-bind="{ ...$attrs, ...(error ? { 'aria-invalid': true } : {}) }"
      :id="radioId"
      :value="value"
      :disabled="disabled"
      data-slot="radio-group-item"
      :class="cn('group/radio my-0.5 inline-grid size-10 shrink-0 place-items-center rounded-full text-primary m3-state-layer m3-focus-ring m3-touch-target enabled:cursor-pointer', error && 'text-error', props.class)"
    >
      <span
        data-slot="radio-group-ring"
        aria-hidden="true"
        :class="cn(
          'grid size-5 place-items-center rounded-full border-2 transition-colors',
          fastEffects,
          isDisabled ? 'border-on-surface/38' : error ? 'border-error' : 'border-on-surface-variant group-data-[state=checked]/radio:border-primary',
        )"
      >
        <RadioGroupIndicator
          force-mount
          data-slot="radio-group-indicator"
          :class="cn(
            'size-2.5 scale-0 rounded-full transition-[scale] data-[state=checked]:scale-100',
            fastSpatial,
            isDisabled ? 'bg-on-surface/38' : error ? 'bg-error' : 'bg-primary',
          )"
        />
      </span>
    </RadioGroupItem>
    <label v-if="hasLabel" :for="radioId" data-slot="radio-group-label" :class="cn('m3-body-large select-none', isDisabled ? 'text-on-surface/38' : 'cursor-pointer text-on-surface')">
      <slot>{{ label }}</slot>
    </label>
  </component>
</template>
