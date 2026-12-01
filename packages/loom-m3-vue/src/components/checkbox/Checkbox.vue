<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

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
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Checkbox as SdkCheckbox, CheckboxIndicator } from '@ui-sdk/vue/checkbox'
import { computed, useId } from 'vue'
import type { FunctionalComponent } from 'vue'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = defineProps<CheckboxProps>()
const slots = defineSlots<{ default?: () => unknown; indicator?: () => unknown }>()
const modelValue = defineModel<boolean | 'indeterminate'>({ default: false })
const uid = useId()
const checkboxId = computed(() => props.id ?? `checkbox-${uid}`)
const hasLabel = computed(() => Boolean(props.label || slots.default))
const checkMask = `checkbox-${uid}-check`
const dashMask = `checkbox-${uid}-dash`
const fieldChildren: FunctionalComponent = (_, { slots }) => slots.default?.()

useRipple()
</script>

<template>
  <component :is="hasLabel ? 'div' : fieldChildren" :data-slot="hasLabel ? 'checkbox-field' : undefined">
    <SdkCheckbox
      v-bind="{ ...$attrs, ...(error ? { 'aria-invalid': true } : {}) }"
      :id="checkboxId"
      v-model="modelValue"
      :disabled="disabled"
      :required="required"
      :name="name"
      :value="value"
      data-slot="checkbox"
      :data-state="modelValue === 'indeterminate' ? 'indeterminate' : modelValue ? 'checked' : 'unchecked'"
      :data-invalid="error || undefined"
      :class="cn(props.class)"
      @keydown.enter.prevent
    >
      <span data-slot="checkbox-box" aria-hidden="true">
        <CheckboxIndicator keep-mounted data-slot="checkbox-indicator">
          <slot name="indicator">
            <svg data-slot="checkbox-check" viewBox="0 -960 960 960" fill="currentColor">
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
                />
              </mask>
              <path data-slot="checkbox-check-glyph" :mask="`url(#${checkMask})`" d="m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z" />
            </svg>
            <svg data-slot="checkbox-dash" viewBox="0 -960 960 960" fill="currentColor">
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
                />
              </mask>
              <path data-slot="checkbox-dash-glyph" :mask="`url(#${dashMask})`" d="M240-440q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h480q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H240Z" />
            </svg>
          </slot>
        </CheckboxIndicator>
      </span>
    </SdkCheckbox>
    <label v-if="hasLabel" :for="checkboxId" data-slot="checkbox-label">
      <slot>{{ label }}</slot>
    </label>
  </component>
</template>
