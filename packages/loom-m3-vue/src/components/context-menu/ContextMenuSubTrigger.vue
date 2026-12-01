<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ContextMenuSubTriggerProps {
  as?: string | Component
  asChild?: boolean
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { submenuChevron } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuSubTrigger as Root } from '@ui-sdk/vue/menu'
import { inject, mergeProps } from 'vue'
import { asHTMLElement } from '../../lib/floating'
import { menuContext } from '../menu/context'
import Primitive from '../../lib/Primitive.vue'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ContextMenuSubTriggerProps>(), { as: 'div' })

const context = inject(menuContext)
function setTrigger(value: unknown) {
  if (context) context.trigger.value = asHTMLElement(value)
}

useRipple()
</script>

<template>
  <Root :disabled="disabled">
    <template #render="{ props: bindings, state }">
      <Primitive
        :ref="setTrigger"
        v-bind="mergeProps(bindings, $attrs)"
        :as="as"
        :as-child="asChild"
        :data-slot="$attrs['data-slot'] ?? 'context-menu-sub-trigger'"
        data-m3-action="context-menu-sub-trigger"
        :data-state="state.open ? 'open' : 'closed'"
        :class="cn(props.class)"
      >
        <slot v-if="asChild || as === 'template'" />
        <template v-else>
          <span v-if="$slots.leading" data-slot="context-menu-sub-trigger-leading" aria-hidden="true">
            <slot name="leading" />
          </span>
          <slot />
          <span v-if="$slots.trailing" data-slot="context-menu-sub-trigger-trailing"><slot name="trailing" /></span>
          <span data-slot="context-menu-sub-trigger-icon" aria-hidden="true">
            <slot name="trailing-icon">
              <svg v-bind="submenuChevron.svg" width="24" height="24" aria-hidden="true">
                <path v-bind="submenuChevron.path" />
              </svg>
            </slot>
          </span>
        </template>
      </Primitive>
    </template>
  </Root>
</template>
