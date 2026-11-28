<script lang="ts">
import type { Component } from 'vue'
import type { ClassValue } from '../../lib/cn'

export interface FabProps {
  size?: 'sm' | 'md' | 'lg'
  color?: 'primary' | 'secondary' | 'tertiary' | 'surface'
  extended?: boolean
  lowered?: boolean
  disabled?: boolean
  ariaLabel?: string
  as?: string | Component
  asChild?: boolean
  type?: 'button' | 'submit' | 'reset'
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { Primitive } from 'reka-ui'
import { ref } from 'vue'
import { cn } from '../../lib/cn'
import { useActionButton } from '../../lib/use-action-button'

const props = withDefaults(defineProps<FabProps>(), {
  size: 'md',
  color: 'primary',
  as: 'button',
  type: 'button',
})
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const { usesChild, isButton, onClick } = useActionButton(props, ref(false), event => emit('click', event))

const sizes = {
  sm: 'size-14 rounded-m3-lg [&>svg]:size-6',
  md: 'size-20 rounded-m3-lg-increased [&>svg]:size-7',
  lg: 'size-24 rounded-m3-xl [&>svg]:size-9',
}
const extendedSizes = {
  sm: 'h-14 px-4 gap-3 rounded-m3-lg m3-label-large [&>svg]:size-6',
  md: 'h-16 px-5 gap-3 rounded-m3-lg-increased m3-title-medium [&>svg]:size-7',
  lg: 'h-20 px-6 gap-4 rounded-m3-xl m3-title-large [&>svg]:size-9',
}
const colors = {
  primary: 'bg-primary-container text-on-primary-container',
  secondary: 'bg-secondary-container text-on-secondary-container',
  tertiary: 'bg-tertiary-container text-on-tertiary-container',
  surface: 'bg-surface-container-high text-primary',
}
</script>

<template>
  <Primitive
    :key="usesChild ? 'child' : 'element'"
    ref="primitive"
    :as="as"
    :as-child="asChild"
    v-bind="{
      type: isButton ? type : undefined,
      'aria-label': ariaLabel,
      disabled: isButton && disabled || undefined,
      'aria-disabled': !isButton && disabled || undefined,
      onClick,
    }"
    data-slot="fab"
    :data-size="size"
    :data-color="color"
    :data-extended="extended"
    :data-disabled="disabled ? '' : undefined"
    :class="cn(
      'inline-flex shrink-0 items-center justify-center whitespace-nowrap m3-state-layer m3-focus-ring cursor-pointer data-disabled:cursor-default data-disabled:opacity-38 [&>svg]:shrink-0',
      extended ? extendedSizes[size] : sizes[size],
      colors[color],
      lowered ? 'shadow-elevation-1 hover:shadow-elevation-2' : 'shadow-elevation-3 hover:shadow-elevation-4',
      props.class,
    )"
  >
    <slot v-if="!usesChild" name="icon" />
    <slot />
  </Primitive>
</template>
