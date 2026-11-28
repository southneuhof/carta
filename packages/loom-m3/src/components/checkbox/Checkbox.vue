<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface CheckboxProps {
  disabled?: boolean
  error?: boolean
  required?: boolean
  name?: string
  value?: string
  id?: string
  label?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui'
import { computed, useId } from 'vue'
import { cn } from '../../lib/cn'
import { FieldChildren, fastEffects } from '../../lib/field-classes'

defineOptions({ inheritAttrs: false })

const props = defineProps<CheckboxProps>()
const slots = defineSlots<{ default?: () => unknown; indicator?: () => unknown }>()
const modelValue = defineModel<boolean | 'indeterminate'>({ default: false })
const uid = useId()
const checkboxId = computed(() => props.id ?? `checkbox-${uid}`)
const hasLabel = computed(() => Boolean(props.label || slots.default))
const checkMask = `checkbox-${uid}-check`
const dashMask = `checkbox-${uid}-dash`
</script>

<template>
  <component
    :is="hasLabel ? 'div' : FieldChildren"
    v-bind="hasLabel ? { 'data-slot': 'checkbox-field', class: 'inline-flex items-center gap-2' } : {}"
  >
    <CheckboxRoot
      v-bind="{ ...$attrs, ...(error ? { 'aria-invalid': true } : {}) }"
      :id="checkboxId"
      v-model="modelValue"
      :disabled="disabled"
      :required="required"
      :name="name"
      :value="value"
      data-slot="checkbox"
      :class="cn('group/checkbox inline-grid size-10 shrink-0 place-items-center rounded-full text-primary m3-state-layer m3-focus-ring m3-touch-target enabled:cursor-pointer', error && 'text-error', props.class)"
    >
      <span
        data-slot="checkbox-box"
        aria-hidden="true"
        :class="cn(
          'relative grid size-[18px] place-items-center rounded-[2px] border-2 bg-transparent transition-colors',
          fastEffects,
          disabled
            ? 'border-on-surface/38 text-surface group-data-[state=checked]/checkbox:border-transparent group-data-[state=checked]/checkbox:bg-on-surface/38 group-data-[state=indeterminate]/checkbox:border-transparent group-data-[state=indeterminate]/checkbox:bg-on-surface/38'
            : error
              ? 'border-error text-on-error group-data-[state=checked]/checkbox:bg-error group-data-[state=indeterminate]/checkbox:bg-error'
              : 'border-on-surface-variant text-on-primary group-data-[state=checked]/checkbox:border-primary group-data-[state=checked]/checkbox:bg-primary group-data-[state=indeterminate]/checkbox:border-primary group-data-[state=indeterminate]/checkbox:bg-primary',
        )"
      >
        <CheckboxIndicator
          force-mount
          data-slot="checkbox-indicator"
          class="group/indicator absolute inset-0 grid place-items-center data-[state=unchecked]:invisible"
        >
          <slot name="indicator">
            <svg data-slot="checkbox-check" class="absolute size-4" viewBox="0 -960 960 960" fill="currentColor">
              <mask :id="checkMask" data-slot="checkbox-check-mask">
                <path
                  data-slot="checkbox-check-stroke"
                  d="m210-468 172 172 367-369"
                  fill="none"
                  stroke="white"
                  stroke-width="104"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  pathLength="1"
                  stroke-dasharray="1 2"
                  :class="cn('[stroke-dashoffset:1.2] transition-[stroke-dashoffset] group-data-[state=checked]/indicator:[stroke-dashoffset:0]', fastEffects)"
                />
              </mask>
              <path data-slot="checkbox-check-glyph" :mask="`url(#${checkMask})`" d="m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z" />
            </svg>
            <svg data-slot="checkbox-dash" class="absolute size-4" viewBox="0 -960 960 960" fill="currentColor">
              <mask :id="dashMask" data-slot="checkbox-dash-mask">
                <path
                  data-slot="checkbox-dash-stroke"
                  d="M240-480h480"
                  fill="none"
                  stroke="white"
                  stroke-width="88"
                  stroke-linecap="round"
                  pathLength="1"
                  stroke-dasharray="1 2"
                  :class="cn('[stroke-dashoffset:1.2] transition-[stroke-dashoffset] group-data-[state=indeterminate]/indicator:[stroke-dashoffset:0]', fastEffects)"
                />
              </mask>
              <path data-slot="checkbox-dash-glyph" :mask="`url(#${dashMask})`" d="M240-440q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h480q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H240Z" />
            </svg>
          </slot>
        </CheckboxIndicator>
      </span>
    </CheckboxRoot>
    <label v-if="hasLabel" :for="checkboxId" data-slot="checkbox-label" :class="cn('m3-body-large select-none', disabled ? 'text-on-surface/38' : 'cursor-pointer text-on-surface')">
      <slot>{{ label }}</slot>
    </label>
  </component>
</template>
