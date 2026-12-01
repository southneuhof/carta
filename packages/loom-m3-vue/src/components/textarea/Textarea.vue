<script lang="ts">
import type { ClassValue, FieldVariant } from '@southneuhof/loom-m3-core'

export interface TextareaProps {
  variant?: FieldVariant
  label?: string
  placeholder?: string
  supportingText?: string
  errorText?: string
  error?: boolean
  maxLength?: number
  showCounter?: boolean
  rows?: number
  autoResize?: boolean
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  id?: string
  name?: string
  inputClass?: ClassValue
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { formatFieldCounter, resolveFieldState } from '@southneuhof/loom-m3-core/contracts'
import { computed, ref, useAttrs, useId, useTemplateRef, watch } from 'vue'
import { resizeTextarea } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TextareaProps>(), { variant: 'outlined', rows: 3 })
const modelValue = defineModel<string>({ default: '' })
const input = useTemplateRef<HTMLTextAreaElement>('input')
const attrs = useAttrs()
const uid = useId()
const inputId = computed(() => props.id ?? `textarea-${uid}`)
const supportingId = `textarea-${uid}-supporting`
const focused = ref(false)
const field = computed(() => resolveFieldState({
  supportingText: props.supportingText,
  errorText: props.errorText,
  error: props.error,
  ariaInvalid: attrs['aria-invalid'],
  ariaDescribedBy: attrs['aria-describedby'],
  supportingId,
  placeholder: props.placeholder,
  value: modelValue.value,
  focused: focused.value,
}))

watch([input, modelValue, () => props.autoResize, () => props.rows], (_, __, cleanup) => {
  if (input.value && props.autoResize) cleanup(resizeTextarea(input.value, props.rows))
}, { flush: 'post' })
</script>

<template>
  <div
    data-slot="textarea"
    :data-variant="variant"
    :data-disabled="disabled || undefined"
    :data-invalid="field.invalid || undefined"
    :data-focused="focused || undefined"
    :data-floated="field.floated || undefined"
    :class="cn(props.class)"
  >
    <div data-slot="textarea-container">
      <fieldset v-if="variant === 'outlined'" data-slot="textarea-outline" aria-hidden="true">
        <legend data-slot="textarea-notch">{{ label }}</legend>
      </fieldset>
      <span v-else data-slot="textarea-indicator" aria-hidden="true" />
      <label
        v-if="label"
        :for="inputId"
        data-slot="textarea-label"
      >{{ label }}</label>
      <textarea
        v-bind="$attrs"
        :aria-invalid="field.ariaInvalid"
        :id="inputId"
        ref="input"
        v-model="modelValue"
        data-slot="textarea-input"
        :data-auto-resize="autoResize || undefined"
        :class="cn(inputClass)"
        :name="name"
        :placeholder="placeholder"
        :maxlength="maxLength"
        :rows="rows"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        :aria-describedby="field.describedBy"
        @focus="focused = true"
        @blur="focused = false"
      />
      <span v-if="$slots.trailing" data-slot="textarea-trailing">
        <slot name="trailing" />
      </span>
    </div>
    <div v-if="field.supporting || (showCounter && maxLength !== undefined)" data-slot="textarea-supporting-row">
      <span v-if="field.supporting" :id="supportingId" data-slot="textarea-supporting">{{ field.supporting }}</span>
      <span v-if="showCounter && maxLength !== undefined" data-slot="textarea-counter">
        {{ formatFieldCounter(modelValue.length, maxLength, '/') }}
      </span>
    </div>
  </div>
</template>
