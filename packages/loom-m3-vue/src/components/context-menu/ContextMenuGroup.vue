<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ContextMenuGroupProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuGroup as Root } from '@ui-sdk/vue/menu'
import { mergeProps, provide } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { menuGroupContext } from '../menu/context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ContextMenuGroupProps>(), { as: 'div' })

provide(menuGroupContext, true)
</script>

<template>
  <Root>
    <template #render="{ props: bindings }">
      <Primitive
        v-bind="mergeProps(bindings, $attrs)"
        :as="as"
        :as-child="asChild"
        data-slot="context-menu-group"
        :class="cn(props.class)"
      >
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
