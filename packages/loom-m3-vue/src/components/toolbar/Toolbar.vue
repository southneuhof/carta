<script lang="ts">
import type { ClassValue, Orientation, ToolbarColor, ToolbarVariant } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ToolbarProps {
  variant?: ToolbarVariant
  color?: ToolbarColor
  orientation?: Orientation
  as?: string | Component
  asChild?: boolean
  loop?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Toolbar as Root } from '@ui-sdk/vue/toolbar'
import Primitive from '../../lib/Primitive.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ToolbarProps>(), {
  variant: 'floating',
  color: 'standard',
  orientation: 'horizontal',
  as: 'div',
  loop: true,
})
</script>

<template>
  <Primitive
    :as="$slots.action ? 'div' : 'template'"
    :data-slot="$slots.action ? 'toolbar-with-fab' : undefined"
    :data-orientation="$slots.action ? orientation : undefined"
  >
    <Root
      v-bind="$attrs"
      :orientation="orientation"
      :loop="loop"
      data-slot="toolbar"
      :data-variant="variant"
      :data-color="color"
      :class="cn(props.class)"
    >
      <template #render="{ props: part }">
        <Primitive :as="as" :as-child="asChild" v-bind="part">
          <slot />
        </Primitive>
      </template>
    </Root>
    <div v-if="$slots.action" data-slot="toolbar-fab">
      <slot name="action" />
    </div>
  </Primitive>
</template>
