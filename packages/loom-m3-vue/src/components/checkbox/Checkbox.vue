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
import { check, checkboxCheckMask, checkboxDash, checkboxDashMask } from '@southneuhof/loom-m3-core/icons'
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
            <svg v-bind="check.svg" data-slot="checkbox-check">
              <mask :id="checkMask" data-slot="checkbox-check-mask">
                <path v-bind="checkboxCheckMask" data-slot="checkbox-check-stroke" />
              </mask>
              <path v-bind="check.path" data-slot="checkbox-check-glyph" :mask="`url(#${checkMask})`" />
            </svg>
            <svg v-bind="checkboxDash.svg" data-slot="checkbox-dash">
              <mask :id="dashMask" data-slot="checkbox-dash-mask">
                <path v-bind="checkboxDashMask" data-slot="checkbox-dash-stroke" />
              </mask>
              <path v-bind="checkboxDash.path" data-slot="checkbox-dash-glyph" :mask="`url(#${dashMask})`" />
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
