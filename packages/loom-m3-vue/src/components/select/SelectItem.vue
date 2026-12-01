<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface SelectItemProps {
  value: string
  disabled?: boolean
  textValue?: string
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { SelectItem as SdkItem, SelectItemIndicator, SelectItemText } from '@ui-sdk/vue/select'
import Primitive from '../../lib/Primitive.vue'
import { useOptionSelection, type OptionSelectEvent } from '../../lib/option-selection'
import { selectItemsKey } from './context'
import { useRipple } from '../../lib/useRipple'

const props = defineProps<SelectItemProps>()
const emit = defineEmits<{ select: [event: OptionSelectEvent<string>] }>()
useOptionSelection(selectItemsKey, () => props.value, event => emit('select', event))

useRipple()
</script>

<template>
  <SdkItem :value="value" :disabled="disabled" :label="textValue" :class="cn('m3-state-layer', props.class)" data-slot="select-item">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'div'" :as-child="asChild" data-slot="select-item">
        <SelectItemText data-slot="select-item-text"><slot /></SelectItemText>
        <SelectItemIndicator data-slot="select-item-indicator" aria-hidden="true">
          <slot name="indicator">
            <svg data-slot="select-item-check" viewBox="0 -960 960 960" width="20" height="20" fill="currentColor">
              <path data-slot="select-item-check-glyph" d="m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z" />
            </svg>
          </slot>
        </SelectItemIndicator>
      </Primitive>
    </template>
  </SdkItem>
</template>
