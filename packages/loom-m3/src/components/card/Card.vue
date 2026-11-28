<script lang="ts">
import type { Component } from 'vue'
import type { ClassValue } from '../../lib/cn'

export interface CardProps {
  variant?: 'elevated' | 'filled' | 'outlined'
  interactive?: boolean
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { Primitive } from 'reka-ui'
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<CardProps>(), { variant: 'filled', interactive: false, disabled: false, as: 'div' })

const variants = {
  elevated: 'bg-surface-container-low shadow-elevation-1',
  filled: 'bg-surface-container-highest',
  outlined: 'bg-surface border border-outline-variant',
}
</script>

<template>
  <Primitive
    :key="asChild || as === 'template' ? 'child' : 'element'"
    :as="as"
    :as-child="asChild"
    v-bind="{
      disabled: as === 'button' && !asChild && disabled ? true : undefined,
      'aria-disabled': disabled ? true : undefined,
    }"
    data-slot="card"
    :data-variant="variant"
    :data-disabled="disabled ? '' : undefined"
    :class="cn(
      'rounded-m3-md flex flex-col text-on-surface',
      variants[variant],
      variant === 'elevated' && interactive && !disabled && 'hover:shadow-elevation-2',
      interactive && 'm3-state-layer m3-focus-ring cursor-pointer transition-[box-shadow,background-color,border-color] duration-(--md-sys-motion-spring-fast-effects-duration) ease-m3-fast-effects',
      disabled && 'opacity-38 pointer-events-none shadow-none',
      props.class,
    )"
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
