<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface MenuSubTriggerProps {
  as?: string | Component
  asChild?: boolean
  disabled?: boolean
  textValue?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core'
import { MenuSubTrigger as Root } from '@ui-sdk/vue/menu'
import { inject, mergeProps } from 'vue'
import { asHTMLElement } from '../../lib/floating'
import { menuContext } from './context'
import Primitive from '../../lib/Primitive.vue'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<MenuSubTriggerProps>(), { as: 'div' })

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
        :data-slot="$attrs['data-slot'] ?? 'menu-sub-trigger'"
        data-m3-action="menu-sub-trigger"
        :data-state="state.open ? 'open' : 'closed'"
        :class="cn(props.class)"
      >
        <slot v-if="asChild || as === 'template'" />
        <template v-else>
          <span v-if="$slots.leading" data-slot="menu-sub-trigger-leading" aria-hidden="true">
            <slot name="leading" />
          </span>
          <slot />
          <span v-if="$slots.trailing" data-slot="menu-sub-trigger-trailing"><slot name="trailing" /></span>
          <span data-slot="menu-sub-trigger-icon" aria-hidden="true">
            <slot name="trailing-icon">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
                <path transform="translate(0 24) scale(.025)" d="M504-480 348-636q-11-11-11-28t11-28q11-11 28-11t28 11l184 184q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13L404-268q-11 11-28 11t-28-11q-11-11-11-28t11-28l156-156Z" />
              </svg>
            </slot>
          </span>
        </template>
      </Primitive>
    </template>
  </Root>
</template>
