<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { PopoverReference } from './context'

export interface PopoverAnchorProps {
  as?: string | Component
  asChild?: boolean
  reference?: PopoverReference
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { inject, onScopeDispose, shallowRef, watchEffect } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { asHTMLElement } from '../../lib/floating'
import { popoverContext } from './context'

const props = withDefaults(defineProps<PopoverAnchorProps>(), { as: 'div' })
const context = inject(popoverContext)

const element = shallowRef<HTMLElement | null>(null)
watchEffect(() => {
  if (context) context.anchor.value = props.reference ?? element.value
})
onScopeDispose(() => {
  if (context && context.anchor.value === (props.reference ?? element.value)) context.anchor.value = null
})

function setAnchor(value: unknown) {
  element.value = asHTMLElement(value)
}
</script>

<template>
  <Primitive :ref="setAnchor" :as="as" :as-child="asChild" data-slot="popover-anchor" :class="cn(props.class)">
    <slot />
  </Primitive>
</template>
