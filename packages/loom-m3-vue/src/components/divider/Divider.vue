<script lang="ts">
import type { ClassValue, DividerInset, Orientation } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface DividerProps {
  orientation?: Orientation
  inset?: DividerInset
  decorative?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Separator } from '@ui-sdk/vue/separator'
import Primitive from '../../lib/Primitive.vue'

const props = withDefaults(defineProps<DividerProps>(), { orientation: 'horizontal', inset: 'none', decorative: true })
</script>

<template>
  <Separator :orientation="orientation" :decorative="decorative" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive
        v-bind="{ ...bindings, 'aria-orientation': !decorative && orientation === 'vertical' ? orientation : undefined }"
        :as="as"
        :as-child="asChild"
        data-slot="divider"
        :data-inset="inset"
      >
        <slot />
      </Primitive>
    </template>
  </Separator>
</template>
