<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ContextMenuLabelProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuGroupLabel as Root } from '@ui-sdk/vue/menu'
import { mergeProps, inject } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { menuGroupContext } from '../menu/context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ContextMenuLabelProps>(), { as: 'div' })

const inGroup = inject(menuGroupContext, false)
</script>

<template>
  <Root v-if="inGroup">
    <template #render="{ props: bindings }">
      <Primitive
        v-bind="mergeProps(bindings, $attrs)"
        :as="as"
        :as-child="asChild"
        data-slot="context-menu-label"
        :class="cn(props.class)"
      >
        <slot />
      </Primitive>
    </template>
  </Root>
  <Primitive v-else v-bind="$attrs" :as="as" :as-child="asChild" data-slot="context-menu-label" :class="cn(props.class)">
    <slot />
  </Primitive>
</template>
