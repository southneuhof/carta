<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface TabsProps {
  variant?: 'primary' | 'secondary'
  defaultValue?: string | number
  orientation?: 'horizontal' | 'vertical'
  modelValue?: string | number
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { TabsRoot } from 'reka-ui'
import { provide } from 'vue'
import { cn } from '../../lib/cn'
import { tabsContext } from './context'

const props = withDefaults(defineProps<Omit<TabsProps, 'modelValue'>>(), {
  variant: 'primary',
  orientation: 'horizontal',
})
const modelValue = defineModel<string | number | undefined>()
provide(tabsContext, props)
</script>

<template>
  <TabsRoot
    v-slot="slotProps"
    v-model="modelValue"
    :default-value="defaultValue"
    :orientation="orientation"
    data-slot="tabs"
    :data-variant="variant"
    :class="cn(props.class)"
  >
    <slot v-bind="slotProps" />
  </TabsRoot>
</template>
