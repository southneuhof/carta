<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface NavigationRailItemProps {
  active?: boolean
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { inject } from 'vue'
import ActionControl from '../../lib/ActionControl.vue'
import { navigationRailContext } from './context'

const props = withDefaults(defineProps<NavigationRailItemProps>(), { as: 'button' })
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const expanded = inject(navigationRailContext, undefined)
</script>

<template>
  <ActionControl
    slot-name="navigation-rail-item"
    :as="as"
    :as-child="asChild"
    :disabled="disabled"
    :data-active="active"
    v-bind="{ 'aria-current': active ? 'page' : undefined }"
    :class="cn(props.class)"
    @click="emit('click', $event)"
  >
    <slot v-if="asChild || as === 'template'" />
    <template v-else>
      <span data-slot="navigation-rail-item-indicator" aria-hidden="true">
        <slot v-if="active && $slots['active-icon']" name="active-icon" />
        <slot v-else name="icon" />
        <span v-if="!expanded && $slots.badge" data-slot="navigation-rail-item-icon-badge">
          <slot name="badge" />
        </span>
      </span>
      <span data-slot="navigation-rail-item-label"><slot /></span>
      <span v-if="expanded && $slots.badge" data-slot="navigation-rail-item-badge">
        <slot name="badge" />
      </span>
    </template>
  </ActionControl>
</template>
