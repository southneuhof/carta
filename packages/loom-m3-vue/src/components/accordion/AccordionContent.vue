<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface AccordionContentProps {
  forceMount?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core'
import { AccordionPanel as Root } from '@ui-sdk/vue/accordion'
import { inject, mergeProps } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { accordionContext, accordionItemUnmount } from './context'

const props = withDefaults(defineProps<AccordionContentProps>(), { as: 'div' })
const emit = defineEmits<{ contentFound: [] }>()
const context = inject(accordionContext)
const unmount = inject(accordionItemUnmount, () => true)

function contentAttributes(part: Record<string, unknown>): Record<string, unknown> {
  return mergeProps(part, {
    hidden: props.forceMount ? undefined : part.hidden,
    onBeforematch: () => emit('contentFound'),
  })
}
</script>

<template>
  <Root
    keep-mounted
    :hidden-until-found="!forceMount && !unmount()"
    :class="cn(props.class)"
  >
    <template #render="{ props: part, state }">
      <Primitive
        :as="as"
        :key="asChild && !forceMount && !state.open && part.hidden !== undefined && unmount() ? 'shell' : 'content'"
        :as-child="asChild && (forceMount || state.open || part.hidden === undefined || !unmount())"
        v-bind="contentAttributes(part)"
        data-slot="accordion-content"
        :data-orientation="context?.orientation()"
        :data-state="state.open ? 'open' : 'closed'"
      >
        <slot v-if="forceMount || state.open || part.hidden === undefined || !unmount()" />
      </Primitive>
    </template>
  </Root>
</template>
