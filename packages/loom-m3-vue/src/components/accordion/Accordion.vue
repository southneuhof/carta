<script lang="ts">
import type { ClassValue, Orientation, SelectionMode } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface AccordionProps {
  type?: SelectionMode
  collapsible?: boolean
  disabled?: boolean
  defaultValue?: string | string[]
  modelValue?: string | string[]
  dir?: 'ltr' | 'rtl'
  orientation?: Orientation
  unmountOnHide?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { handleAccordionKeydown } from '@southneuhof/loom-m3-core/dom/accordion-keyboard'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Accordion as Root } from '@ui-sdk/vue/accordion'
import { computed, provide, ref, watch } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { accordionContext } from './context'

const props = withDefaults(defineProps<Omit<AccordionProps, 'modelValue'>>(), {
  type: 'single',
  collapsible: true,
  disabled: false,
  orientation: 'vertical',
  unmountOnHide: true,
  as: 'div',
})
const modelValue = defineModel<string | string[]>()
const initialValue = ref(props.defaultValue)
watch(modelValue, () => { initialValue.value = undefined }, { flush: 'sync' })

function fromValues(values: string[]): string | string[] | undefined {
  return props.type === 'multiple' ? values : values[0]
}

const value = computed(() => {
  const current = modelValue.value ?? initialValue.value
  return typeof current === 'string' ? [current] : current ?? []
})
provide(accordionContext, { orientation: () => props.orientation, unmountOnHide: () => props.unmountOnHide })

function updateValue(values: string[]) {
  initialValue.value = undefined
  modelValue.value = fromValues(values)
}

function navigate(event: KeyboardEvent) {
  if (event.currentTarget instanceof Element) handleAccordionKeydown(event, event.currentTarget, props)
}
</script>

<template>
  <Root
    :value="value"
    :multiple="type === 'multiple'"
    :collapsible="collapsible"
    :disabled="disabled"
    :dir="dir"
    data-slot="accordion"
    :data-orientation="orientation"
    :class="cn(props.class)"
    @update:value="updateValue"
    @keydown="navigate"
  >
    <template #render="{ props: part, state }">
      <Primitive :as="as" :as-child="asChild" v-bind="part">
        <slot :model-value="fromValues(state.value)" />
      </Primitive>
    </template>
  </Root>
</template>
