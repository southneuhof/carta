<script lang="ts">
import type { ClassValue, FieldVariant } from '@southneuhof/loom-m3-core'

export interface TextFieldProps {
  variant?: FieldVariant
  label?: string
  placeholder?: string
  supportingText?: string
  errorText?: string
  error?: boolean
  prefix?: string
  suffix?: string
  maxLength?: number
  showCounter?: boolean
  type?: string
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  id?: string
  name?: string
  autocomplete?: string
  inputClass?: ClassValue
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TextFieldProps>(), {
  variant: 'outlined',
  type: 'text',
})
const modelValue = defineModel<string>({ default: '' })
const uid = useId()
const inputId = computed(() => props.id ?? `text-field-${uid}`)
const supportingId = `text-field-${uid}-supporting`
const focused = ref(false)
const isInvalid = computed(() => Boolean(props.error || props.errorText))
const isFloated = computed(() => focused.value || modelValue.value.length > 0 || Boolean(props.placeholder) || Boolean(props.prefix))
const supporting = computed(() => props.errorText || props.supportingText)
</script>

<template>
  <div
    data-slot="text-field"
    :data-variant="variant"
    :data-disabled="disabled || undefined"
    :data-invalid="isInvalid || undefined"
    :data-focused="focused || undefined"
    :data-floated="isFloated || undefined"
    :class="cn(props.class)"
  >
    <div data-slot="text-field-container">
      <fieldset v-if="variant === 'outlined'" data-slot="text-field-outline" aria-hidden="true">
        <legend data-slot="text-field-notch">{{ label }}</legend>
      </fieldset>
      <span v-else data-slot="text-field-indicator" aria-hidden="true" />
      <label
        v-if="label"
        :for="inputId"
        data-slot="text-field-label"
      >{{ label }}</label>
      <span v-if="$slots.leading" data-slot="text-field-leading">
        <slot name="leading" />
      </span>
      <div data-slot="text-field-content">
        <span v-if="prefix" data-slot="text-field-prefix">{{ prefix }}</span>
        <input
          v-bind="{ ...$attrs, ...(isInvalid ? { 'aria-invalid': true } : {}) }"
          :id="inputId"
          v-model="modelValue"
          data-slot="text-field-input"
          :class="cn(inputClass)"
          :type="type"
          :name="name"
          :autocomplete="autocomplete"
          :placeholder="placeholder"
          :maxlength="maxLength"
          :disabled="disabled"
          :readonly="readonly"
          :required="required"
          :aria-describedby="[$attrs['aria-describedby'], supporting && supportingId].filter(Boolean).join(' ') || undefined"
          @focus="focused = true"
          @blur="focused = false"
        >
        <span v-if="suffix" v-show="!label || isFloated" data-slot="text-field-suffix">{{ suffix }}</span>
      </div>
      <span v-if="$slots.trailing" data-slot="text-field-trailing">
        <slot name="trailing" />
      </span>
    </div>
    <div v-if="supporting || (showCounter && maxLength !== undefined)" data-slot="text-field-supporting-row">
      <span v-if="supporting" :id="supportingId" data-slot="text-field-supporting">{{ supporting }}</span>
      <span v-if="showCounter && maxLength !== undefined" data-slot="text-field-counter">
        {{ modelValue.length }}/{{ maxLength }}
      </span>
    </div>
  </div>
</template>
