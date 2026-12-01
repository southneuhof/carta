<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface MenuTriggerProps {
  as?: string | Component
  asChild?: boolean
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuTrigger as Root } from '@ui-sdk/vue/menu'
import { inject, mergeProps } from 'vue'
import { asHTMLElement } from '../../lib/floating'
import { menuContext } from './context'
import Primitive from '../../lib/Primitive.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<MenuTriggerProps>(), { as: 'button' })

const context = inject(menuContext)
function setTrigger(value: unknown) {
  if (context) context.trigger.value = asHTMLElement(value)
}
</script>

<template>
  <Root :disabled="disabled">
    <template #render="{ props: bindings, state }">
      <Primitive
        :ref="setTrigger"
        v-bind="mergeProps(bindings, { dir: context?.direction() }, $attrs)"
        :as="as"
        :as-child="asChild"
        :data-slot="$attrs['data-slot'] ?? 'menu-trigger'"
        :data-state="state.open ? 'open' : 'closed'"
        :class="cn(props.class)"
      >
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
