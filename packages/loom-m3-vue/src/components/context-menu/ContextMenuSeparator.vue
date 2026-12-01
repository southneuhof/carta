<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ContextMenuSeparatorProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuSeparator as Root } from '@ui-sdk/vue/menu'
import { mergeProps } from 'vue'
import Primitive from '../../lib/Primitive.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ContextMenuSeparatorProps>(), { as: 'div' })

</script>

<template>
  <Root>
    <template #render="{ props: bindings }">
      <Primitive
        v-bind="mergeProps(bindings, $attrs)"
        :as="as"
        :as-child="asChild"
        data-slot="context-menu-separator"
        :class="cn(props.class)"
      >

      </Primitive>
    </template>
  </Root>
</template>
