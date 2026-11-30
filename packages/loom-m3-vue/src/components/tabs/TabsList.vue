<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface TabsListProps {
  loop?: boolean
  as?: string | Component
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core'
import { TabsIndicator, TabsList as Root } from '@ui-sdk/vue/tabs'
import { inject, watchEffect } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { tabsContext } from './context'

const props = withDefaults(defineProps<TabsListProps>(), { loop: true, as: 'div' })
const context = inject(tabsContext)

if (context) watchEffect(() => { context.loop.value = props.loop })

function listAttributes(part: Record<string, unknown>, orientation: string): Record<string, unknown> {
  return { ...part, 'aria-orientation': orientation }
}
</script>

<template>
  <Root data-slot="tabs-list" :class="cn(props.class)">
    <template #render="{ props: part, state }">
      <Primitive :as="as" v-bind="listAttributes(part, state.orientation)">
        <slot />
        <TabsIndicator
          data-slot="tabs-indicator"
          :style="state.orientation === 'vertical'
            ? { '--m3-tabs-indicator-size': 'var(--active-tab-height)', '--m3-tabs-indicator-position': 'var(--active-tab-top)' }
            : { '--m3-tabs-indicator-size': 'var(--active-tab-width)', '--m3-tabs-indicator-position': 'var(--active-tab-left)' }"
        />
      </Primitive>
    </template>
  </Root>
</template>
