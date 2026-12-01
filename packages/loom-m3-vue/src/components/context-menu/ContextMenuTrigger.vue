<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ContextMenuTriggerProps {
  as?: string | Component
  asChild?: boolean
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { bindContextMenuHold } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuContextTrigger as Root } from '@ui-sdk/vue/menu'
import { inject, mergeProps, onScopeDispose } from 'vue'
import { asHTMLElement } from '../../lib/floating'
import { menuContext } from '../menu/context'
import Primitive from '../../lib/Primitive.vue'
import { contextMenuDelay } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ContextMenuTriggerProps>(), { as: 'div' })

const context = inject(menuContext)
const pressDelay = inject(contextMenuDelay)
let release: (() => void) | undefined
onScopeDispose(() => release?.())

function setTrigger(value: unknown) {
  release?.()
  const element = asHTMLElement(value)
  if (context) context.trigger.value = element
  release = element && pressDelay ? bindContextMenuHold(element, pressDelay, () => props.disabled) : undefined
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
        :data-slot="$attrs['data-slot'] ?? 'context-menu-trigger'"
        :data-state="state.open ? 'open' : 'closed'"
        :class="cn(props.class)"
      >
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
