<script lang="ts">
import type { Component } from 'vue'
import type { ClassValue } from '../../lib/cn'

export interface NavigationBarItemProps {
  active?: boolean
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { Primitive } from 'reka-ui'
import { ref } from 'vue'
import { cn } from '../../lib/cn'
import { useActionButton } from '../../lib/use-action-button'

const props = withDefaults(defineProps<NavigationBarItemProps>(), { as: 'button' })
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const { usesChild, isButton, onClick } = useActionButton(props, ref(false), event => emit('click', event))
</script>

<template>
  <Primitive
    :key="usesChild ? 'child' : 'element'"
    ref="primitive"
    :as="as"
    :as-child="asChild"
    v-bind="{
      type: isButton ? 'button' : undefined,
      'aria-current': active ? 'page' : undefined,
      disabled: isButton && disabled || undefined,
      'aria-disabled': !isButton && disabled || undefined,
      onClick,
    }"
    data-slot="navigation-bar-item"
    :data-active="active"
    :data-disabled="disabled ? '' : undefined"
    :class="cn('flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[28px] px-1 m3-label-medium m3-focus-ring cursor-pointer data-disabled:cursor-default data-disabled:opacity-38', props.class)"
  >
    <slot v-if="usesChild" />
    <template v-else>
      <span
        data-slot="navigation-bar-item-indicator"
        :data-disabled="disabled ? '' : undefined"
        aria-hidden="true"
        :class="cn('relative inline-flex h-8 w-16 max-w-full shrink-0 items-center justify-center rounded-[16px] m3-state-layer [&>svg]:size-6', active && 'bg-secondary-container text-on-secondary-container')"
      >
        <slot v-if="active && $slots['active-icon']" name="active-icon" />
        <slot v-else name="icon" />
        <span v-if="$slots.badge" data-slot="navigation-bar-item-badge" class="absolute -top-1 start-1/2 ms-2">
          <slot name="badge" />
        </span>
      </span>
      <span data-slot="navigation-bar-item-label" class="max-w-full truncate"><slot /></span>
    </template>
  </Primitive>
</template>
