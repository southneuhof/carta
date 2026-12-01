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
  const root = event.currentTarget
  const trigger = event.target
  if (
    event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey
    || !(root instanceof HTMLElement) || !(trigger instanceof HTMLElement)
    || !trigger.matches('[data-slot="accordion-trigger"]')
    || trigger.closest('[data-slot="accordion"]') !== root
  ) return

  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-slot="accordion-trigger"]:not([data-disabled])'))
    .filter(item => item.closest('[data-slot="accordion"]') === root)
  const index = items.indexOf(trigger)
  if (index < 0) return

  const vertical = props.orientation === 'vertical'
  const rtl = !vertical && getComputedStyle(root).direction === 'rtl'
  const next = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
  const previous = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'

  let target: HTMLElement | undefined
  switch (event.key) {
    case 'Home': target = items[0]; break
    case 'End': target = items.at(-1); break
    case next: target = items[(index + 1) % items.length]; break
    case previous: target = items[(index + items.length - 1) % items.length]; break
  }
  if (!target) return
  event.preventDefault()
  target.focus()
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
