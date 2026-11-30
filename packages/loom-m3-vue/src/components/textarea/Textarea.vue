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
import { computed, ref, useId, useTemplateRef, watch } from 'vue'
import { cn } from '@southneuhof/loom-m3-core'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TextareaProps>(), { variant: 'outlined', rows: 3 })
const modelValue = defineModel<string>({ default: '' })
const input = useTemplateRef<HTMLTextAreaElement>('input')
const uid = useId()
const inputId = computed(() => props.id ?? `textarea-${uid}`)
const supportingId = `textarea-${uid}-supporting`
const focused = ref(false)
const isInvalid = computed(() => Boolean(props.error || props.errorText))
const isFloated = computed(() => focused.value || modelValue.value.length > 0 || Boolean(props.placeholder))
const supporting = computed(() => props.errorText || props.supportingText)

watch([input, modelValue, () => props.autoResize, () => props.rows], () => {
  const element = input.value
  if (!element) return

  element.style.height = ''
  if (props.autoResize) {
    element.style.minHeight = `${props.rows}lh`
    element.style.height = '0px'
    element.style.height = `${element.scrollHeight}px`
  } else {
    element.style.minHeight = ''
  }
}, { flush: 'post' })
</script>

<template>
  <div
    data-slot="textarea"
    :data-variant="variant"
    :data-disabled="disabled || undefined"
    :data-invalid="isInvalid || undefined"
    :data-focused="focused || undefined"
    :data-floated="isFloated || undefined"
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
        v-bind="{ ...$attrs, ...(isInvalid ? { 'aria-invalid': true } : {}) }"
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
        :aria-describedby="[$attrs['aria-describedby'], supporting && supportingId].filter(Boolean).join(' ') || undefined"
        @focus="focused = true"
        @blur="focused = false"
      />
      <span v-if="$slots.trailing" data-slot="textarea-trailing">
        <slot name="trailing" />
      </span>
    </div>
    <div v-if="supporting || (showCounter && maxLength !== undefined)" data-slot="textarea-supporting-row">
      <span v-if="supporting" :id="supportingId" data-slot="textarea-supporting">{{ supporting }}</span>
      <span v-if="showCounter && maxLength !== undefined" data-slot="textarea-counter">
        {{ modelValue.length }}/{{ maxLength }}
      </span>
    </div>
  </div>
</template>
