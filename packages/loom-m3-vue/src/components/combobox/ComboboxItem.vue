<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { ComboboxValue } from './context'

export interface ComboboxItemProps<T extends ComboboxValue = ComboboxValue> {
  value: T
  disabled?: boolean
  textValue?: string
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts" generic="T extends ComboboxValue = ComboboxValue">
import { check } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxItem as SdkItem, ComboboxItemText } from '@ui-sdk/vue/combobox'
import Primitive from '../../lib/Primitive.vue'
import { useOptionSelection, type OptionSelectEvent } from '../../lib/option-selection'
import ComboboxItemIndicator from './ComboboxItemIndicator.vue'
import { comboboxItemsKey } from './context'
import { useRipple } from '../../lib/useRipple'

const props = defineProps<ComboboxItemProps<T>>()
const emit = defineEmits<{ select: [event: OptionSelectEvent<T>] }>()
useOptionSelection(comboboxItemsKey, () => props.value, event => emit('select', event))

useRipple()
</script>

<template>
  <SdkItem :value="value" :disabled="disabled" :label="textValue" :class="cn('m3-state-layer', props.class)" data-slot="combobox-item">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'div'" :as-child="asChild" data-slot="combobox-item">
        <ComboboxItemText data-slot="combobox-item-text"><slot /></ComboboxItemText>
        <ComboboxItemIndicator>
          <slot name="indicator">
            <svg v-bind="check.svg" data-slot="combobox-item-check" width="20" height="20">
              <path v-bind="check.path" data-slot="combobox-item-check-glyph" />
            </svg>
          </slot>
        </ComboboxItemIndicator>
      </Primitive>
    </template>
  </SdkItem>
</template>
