<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface AccordionItemProps {
  value: string
  disabled?: boolean
  unmountOnHide?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { AccordionItem as Root } from '@ui-sdk/vue/accordion'
import { inject, provide } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { accordionContext, accordionItemUnmount } from './context'

const props = withDefaults(defineProps<AccordionItemProps>(), { as: 'div', unmountOnHide: undefined })
const context = inject(accordionContext)
provide(accordionItemUnmount, () => props.unmountOnHide ?? context?.unmountOnHide() ?? true)
</script>

<template>
  <Root :value="value" :disabled="disabled" data-slot="accordion-item" :class="cn(props.class)">
    <template #render="{ props: part, state }">
      <Primitive
        :as="as"
        :as-child="asChild"
        v-bind="part"
        :data-orientation="context?.orientation()"
        :data-state="state.open ? 'open' : 'closed'"
      >
        <slot :open="state.open" />
      </Primitive>
    </template>
  </Root>
</template>
