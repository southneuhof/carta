<script lang="ts">
import type { Component } from 'vue'
import type { ClassValue, CardVariant } from '@southneuhof/loom-m3-core'

export interface CardProps {
  variant?: CardVariant
  interactive?: boolean
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import Primitive from '../../lib/Primitive.vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { useRipple } from '../../lib/useRipple'

const props = withDefaults(defineProps<CardProps>(), { variant: 'filled', interactive: false, disabled: false, as: 'div' })

useRipple()
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    v-bind="{
      disabled: as === 'button' && !asChild && disabled ? true : undefined,
      'aria-disabled': disabled ? true : undefined,
    }"
    data-slot="card"
    :data-variant="variant"
    :data-disabled="disabled ? '' : undefined"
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
