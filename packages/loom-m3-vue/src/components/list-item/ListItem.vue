<script lang="ts">
import type { Component } from 'vue'
import type { ClassValue, ListItemLines } from '@southneuhof/loom-m3-core'

export interface ListItemProps {
  lines?: ListItemLines
  variant?: 'standard' | 'segmented'
  interactive?: boolean
  selected?: boolean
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

const props = withDefaults(defineProps<ListItemProps>(), { lines: 1, variant: 'standard', interactive: false, selected: false, disabled: false, as: 'div' })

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
    data-slot="list-item"
    :data-lines="lines"
    :data-variant="variant"
    :data-selected="selected ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
    :data-interactive="interactive ? '' : undefined"
    :class="cn(props.class)"
  >
    <slot v-if="asChild || as === 'template'" />
    <template v-else>
      <span v-if="$slots.leading" data-slot="list-item-leading">
        <slot name="leading" />
      </span>
      <div data-slot="list-item-content">
        <span v-if="$slots.overline" data-slot="list-item-overline">
          <slot name="overline" />
        </span>
        <span data-slot="list-item-headline"><slot /></span>
        <span v-if="$slots.supporting" data-slot="list-item-supporting">
          <slot name="supporting" />
        </span>
      </div>
      <span v-if="$slots.trailing" data-slot="list-item-trailing">
        <slot name="trailing" />
      </span>
    </template>
  </Primitive>
</template>
