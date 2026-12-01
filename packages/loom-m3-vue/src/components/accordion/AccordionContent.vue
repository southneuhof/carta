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
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { AccordionPanel as Root } from '@ui-sdk/vue/accordion'
import { inject, mergeProps, onMounted, type VNode } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { accordionContext, accordionItemUnmount } from './context'

const props = withDefaults(defineProps<AccordionContentProps>(), { as: 'div' })
const emit = defineEmits<{ contentFound: [] }>()
const context = inject(accordionContext)
const unmount = inject(accordionItemUnmount, () => true)
let mounted = false
onMounted(() => { mounted = true })

function contentAttributes(part: Record<string, unknown>): Record<string, unknown> {
  return mergeProps(part, {
    hidden: props.forceMount ? undefined : part.hidden,
    onBeforematch: () => emit('contentFound'),
  })
}

function syncOpeningHeight({ el }: VNode) {
  if (!props.forceMount && el instanceof HTMLElement && el.hasAttribute('data-starting-style')) {
    el.style.setProperty('--accordion-panel-height', `${el.scrollHeight}px`)
  }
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
        :style="asChild && mounted ? { '--m3-accordion-initial-height': '0px' } : undefined"
        data-slot="accordion-content"
        :data-force-mount="forceMount ? '' : undefined"
        :data-orientation="context?.orientation()"
        :data-state="state.open ? 'open' : 'closed'"
        @vue:mounted="syncOpeningHeight"
        @vue:updated="syncOpeningHeight"
      >
        <slot v-if="forceMount || state.open || part.hidden === undefined || !unmount()" />
      </Primitive>
    </template>
  </Root>
</template>
