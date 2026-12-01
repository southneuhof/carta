<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { MenuRadioValue } from './context'

export interface MenuRadioGroupProps {
  as?: string | Component
  asChild?: boolean
  modelValue?: MenuRadioValue
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuGroup as Root } from '@ui-sdk/vue/menu'
import { mergeProps, provide } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { menuGroupContext, menuRadioContext } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Omit<MenuRadioGroupProps, 'modelValue'>>(), { as: 'div' })

const model = defineModel<MenuRadioValue>({ default: '' })
provide(menuGroupContext, true)
provide(menuRadioContext, { value: () => model.value, select: value => { model.value = value } })
</script>

<template>
  <Root>
    <template #render="{ props: bindings }">
      <Primitive
        v-bind="mergeProps(bindings, $attrs)"
        :as="as"
        :as-child="asChild"
        data-slot="menu-radio-group"
        :class="cn(props.class)"
      >
        <slot :model-value="model" />
      </Primitive>
    </template>
  </Root>
</template>
