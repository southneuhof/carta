<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ContextMenuItemProps {
  as?: string | Component
  asChild?: boolean
  disabled?: boolean
  textValue?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuItem as Root } from '@ui-sdk/vue/menu'
import { mergeProps, useAttrs } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import InertMenuItem from '../menu/InertMenuItem'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ContextMenuItemProps>(), { as: 'div' })
const emit = defineEmits<{ select: [event: Event] }>()
const attrs = useAttrs()
const slotName = typeof attrs['data-slot'] === 'string' ? attrs['data-slot'] : 'context-menu-item'

function select(event: Event) {
  emit('select', event)
}

useRipple()
</script>

<template>
  <component :is="disabled ? InertMenuItem : Root" :label="textValue" :on-select="select">
    <template #render="{ props: bindings }">
      <Primitive
        v-bind="mergeProps(bindings, $attrs)"
        :as="as"
        :as-child="asChild"
        :data-slot="slotName"
        :class="cn(props.class)"
      >
        <slot v-if="asChild || as === 'template'" />
        <template v-else>
          <span v-if="$slots.leading" :data-slot="`${slotName}-leading`" aria-hidden="true">
            <slot name="leading" />
          </span>
          <slot />
          <span v-if="$slots.trailing" :data-slot="`${slotName}-trailing`"><slot name="trailing" /></span>
        </template>
      </Primitive>
    </template>
  </component>
</template>
