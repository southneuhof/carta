<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { TabValue } from './context'

export interface TabsContentProps {
  value: TabValue
  forceMount?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { TabsPanel as Root } from '@ui-sdk/vue/tabs'
import { inject } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { tabKey, tabsContext } from './context'

const props = withDefaults(defineProps<TabsContentProps>(), { as: 'div' })
const context = inject(tabsContext)
</script>

<template>
  <Root :value="tabKey(value)" keep-mounted tabindex="0" :class="cn(props.class)">
    <template #render="{ props: part, state }">
      <Primitive
        :as="as"
        :key="asChild && !forceMount && !state.selected && context?.unmountOnHide() !== false ? 'shell' : 'content'"
        :as-child="asChild && (forceMount || state.selected || context?.unmountOnHide() === false)"
        v-bind="forceMount ? { ...part, hidden: undefined } : part"
        data-slot="tabs-content"
        :data-state="state.selected ? 'active' : 'inactive'"
      >
        <slot v-if="forceMount || state.selected || context?.unmountOnHide() === false" />
      </Primitive>
    </template>
  </Root>
</template>
