<script lang="ts">
import type { ClassValue } from '../../lib/cn'
import type { FieldVariant } from '../../lib/field-classes'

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
import { cn } from '../../lib/cn'
import {
  fieldContainer, fieldControl, fieldIndicator, fieldLabel, fieldNotch, fieldOutline, fieldSupporting,
  fieldSupportingColor, filledField,
} from '../../lib/field-classes'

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
const state = computed(() => ({ focused: focused.value, invalid: isInvalid.value, disabled: props.disabled }))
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
  <div data-slot="textarea" :class="cn(props.class)">
    <div
      data-slot="textarea-container"
      :class="cn(fieldContainer, 'flex px-4 pb-4', $slots.trailing && 'items-start gap-2', label && variant === 'filled' ? 'pt-6' : 'pt-4', variant === 'filled' && filledField)"
    >
      <fieldset v-if="variant === 'outlined'" data-slot="textarea-outline" aria-hidden="true" :class="fieldOutline(state)">
        <legend data-slot="textarea-notch" :class="fieldNotch(Boolean(label) && isFloated)">{{ label }}</legend>
      </fieldset>
      <span v-else data-slot="textarea-indicator" aria-hidden="true" :class="fieldIndicator(state)" />
      <label
        v-if="label"
        :for="inputId"
        data-slot="textarea-label"
        :class="fieldLabel({ ...state, variant, floated: isFloated })"
      >{{ label }}</label>
      <textarea
        v-bind="{ ...$attrs, ...(isInvalid ? { 'aria-invalid': true } : {}) }"
        :id="inputId"
        ref="input"
        v-model="modelValue"
        data-slot="textarea-input"
        :class="cn(fieldControl, 'block w-full', autoResize ? 'resize-none overflow-hidden' : 'resize-y', inputClass)"
        :name="name"
        :placeholder="placeholder"
        :maxlength="maxLength"
        :rows="rows"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        @focus="focused = true"
        @blur="focused = false"
        :aria-describedby="[$attrs['aria-describedby'], supporting && supportingId].filter(Boolean).join(' ') || undefined"
      />
      <span v-if="$slots.trailing" data-slot="textarea-trailing" class="inline-flex shrink-0 text-on-surface-variant [&>svg]:size-6">
        <slot name="trailing" />
      </span>
    </div>
    <div v-if="supporting || (showCounter && maxLength !== undefined)" data-slot="textarea-supporting-row" :class="fieldSupporting">
      <span v-if="supporting" :id="supportingId" data-slot="textarea-supporting" :class="fieldSupportingColor(state)">{{ supporting }}</span>
      <span v-if="showCounter && maxLength !== undefined" data-slot="textarea-counter" :class="cn('ms-auto tabular-nums', fieldSupportingColor(state))">
        {{ modelValue.length }}/{{ maxLength }}
      </span>
    </div>
  </div>
</template>
