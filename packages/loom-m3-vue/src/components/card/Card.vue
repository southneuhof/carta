<script lang="ts">
import type { Component } from 'vue'
import type { ClassValue, CardVariant } from '@southneuhof/loom-m3-core'

export interface CardProps {
  variant?: CardVariant
  interactive?: boolean
  href?: string
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
import { computed } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<CardProps>(), { variant: 'filled', interactive: false, disabled: false })

const action = computed(() => resolveActionAttributes({
  as: props.as,
  defaultTag: 'div',
  href: props.href,
  disabled: props.disabled,
}))

useRipple()
</script>

<template>
  <Primitive
    :as="action.tag"
    :as-child="asChild"
    :disable-link="disabled"
    v-bind="{
      ...action.attributes,
      ...(asChild || action.tag === 'template' ? { type: undefined, disabled: undefined, 'aria-disabled': disabled || undefined } : {}),
      ...$attrs,
    }"
    data-slot="card"
    :data-variant="variant"
    :data-interactive="interactive ? '' : undefined"
    :class="cn(props.class)"
  >
    <slot v-if="asChild || as === 'template'" />
    <template v-else>
      <div v-if="$slots.header" data-slot="card-header">
        <slot name="header" />
      </div>
      <slot />
      <div v-if="$slots.footer" data-slot="card-footer">
        <slot name="footer" />
      </div>
    </template>
  </Primitive>
</template>
