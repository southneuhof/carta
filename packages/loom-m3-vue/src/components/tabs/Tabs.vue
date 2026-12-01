<script lang="ts">
import type { ClassValue, Orientation, TabsVariant } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { TabValue } from './context'

export interface TabsProps {
  variant?: TabsVariant
  defaultValue?: TabValue
  orientation?: Orientation
  modelValue?: TabValue
  activationMode?: 'automatic' | 'manual'
  dir?: 'ltr' | 'rtl'
  unmountOnHide?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Tabs as Root } from '@ui-sdk/vue/tabs'
import { computed, provide, ref, watch } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { tabKey, tabsContext, tabValue } from './context'

const props = withDefaults(defineProps<Omit<TabsProps, 'modelValue'>>(), {
  variant: 'primary',
  orientation: 'horizontal',
  unmountOnHide: true,
  as: 'div',
})
const modelValue = defineModel<TabValue>()
const initialValue = ref(props.defaultValue)
const loop = ref(true)

watch(modelValue, () => { initialValue.value = undefined }, { flush: 'sync' })

const selected = computed(() => {
  const value = modelValue.value ?? initialValue.value
  return value === undefined ? null : tabKey(value)
})

provide(tabsContext, { loop, unmountOnHide: () => props.unmountOnHide })

function select(key: string | null) {
  modelValue.value = tabValue(key)
}
</script>

<template>
  <Root
    :value="selected"
    :orientation="orientation"
    :activation="activationMode"
    :loop="loop"
    :dir="dir"
    data-slot="tabs"
    :data-variant="variant"
    :class="cn(props.class)"
    @update:value="select"
  >
    <template #render="{ props: part, state }">
      <Primitive :as="as" :as-child="asChild" v-bind="part">
        <slot :model-value="tabValue(state.value)" />
      </Primitive>
    </template>
  </Root>
</template>
