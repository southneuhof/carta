<script lang="ts">
import type { Component } from 'vue'
import type { ClassValue } from '../../lib/cn'

export interface NavigationRailItemProps {
  active?: boolean
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { Primitive } from 'reka-ui'
import { inject, ref } from 'vue'
import { cn } from '../../lib/cn'
import { useActionButton } from '../../lib/use-action-button'
import { navigationRailContext } from './context'

const props = withDefaults(defineProps<NavigationRailItemProps>(), { as: 'button' })
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const { usesChild, isButton, onClick } = useActionButton(props, ref(false), event => emit('click', event))
const expanded = inject(navigationRailContext, ref(false))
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
    data-slot="navigation-rail-item"
    :data-active="active"
    :data-disabled="disabled ? '' : undefined"
    :class="cn(
      'flex min-w-0 items-center m3-focus-ring cursor-pointer data-disabled:cursor-default data-disabled:opacity-38',
      expanded
        ? 'mx-3 h-14 gap-3 rounded-[28px] px-4 m3-label-large text-start m3-state-layer'
        : 'mx-2 min-h-14 flex-col justify-center gap-1 rounded-[28px] px-1 m3-label-medium text-center',
      expanded && active && 'bg-secondary-container text-on-secondary-container',
      props.class,
    )"
  >
    <slot v-if="usesChild" />
    <template v-else>
      <span
        data-slot="navigation-rail-item-indicator"
        :data-disabled="disabled ? '' : undefined"
        aria-hidden="true"
        :class="cn(
          'relative inline-flex shrink-0 items-center justify-center [&>svg]:size-6',
          expanded ? 'size-6' : 'h-8 w-14 rounded-[16px] m3-state-layer',
          !expanded && active && 'bg-secondary-container text-on-secondary-container',
        )"
      >
        <slot v-if="active && $slots['active-icon']" name="active-icon" />
        <slot v-else name="icon" />
        <span v-if="!expanded && $slots.badge" data-slot="navigation-rail-item-icon-badge" class="absolute -top-1 start-1/2 ms-2">
          <slot name="badge" />
        </span>
      </span>
      <span data-slot="navigation-rail-item-label" :class="expanded ? 'flex-1 truncate' : 'max-w-full truncate'"><slot /></span>
      <span v-if="expanded && $slots.badge" data-slot="navigation-rail-item-badge" class="shrink-0">
        <slot name="badge" />
      </span>
    </template>
  </Primitive>
</template>
