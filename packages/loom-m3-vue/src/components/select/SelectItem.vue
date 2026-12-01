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
import { check } from '@southneuhof/loom-m3-core/icons'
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
            <svg v-bind="check.svg" data-slot="select-item-check" width="20" height="20">
              <path v-bind="check.path" data-slot="select-item-check-glyph" />
            </svg>
          </slot>
        </SelectItemIndicator>
      </Primitive>
    </template>
  </SdkItem>
</template>
