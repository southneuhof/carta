<script lang="ts">
import type { Component } from 'vue'
import type { ClassValue } from '../../lib/cn'

export interface ListItemProps {
  lines?: 1 | 2 | 3
  interactive?: boolean
  selected?: boolean
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { Primitive } from 'reka-ui'
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<ListItemProps>(), { lines: 1, interactive: false, selected: false, disabled: false, as: 'div' })

const layouts = {
  1: 'min-h-14 py-2',
  2: 'min-h-18 py-2',
  3: 'min-h-22 py-3 items-start',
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
    data-slot="list-item"
    :data-lines="lines"
    :data-selected="selected ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
    :class="cn(
      'flex w-full items-center gap-4 px-4 text-on-surface',
      layouts[lines],
      selected && 'bg-secondary-container text-on-secondary-container',
      interactive && !disabled && 'm3-state-layer m3-focus-ring cursor-pointer',
      disabled && 'opacity-38 pointer-events-none',
      props.class,
    )"
  >
    <slot v-if="asChild || as === 'template'" />
    <template v-else>
      <span v-if="$slots.leading" data-slot="list-item-leading" class="inline-flex shrink-0 items-center justify-center text-on-surface-variant [&>svg]:size-6 [&>i]:text-2xl [&>i]:leading-none">
        <slot name="leading" />
      </span>
      <div data-slot="list-item-content" class="min-w-0 flex-1 flex flex-col">
        <span v-if="$slots.overline" data-slot="list-item-overline" class="m3-label-small text-on-surface-variant">
          <slot name="overline" />
        </span>
        <span data-slot="list-item-headline" class="m3-body-large"><slot /></span>
        <span v-if="$slots.supporting" data-slot="list-item-supporting" class="m3-body-medium text-on-surface-variant">
          <slot name="supporting" />
        </span>
      </div>
      <span v-if="$slots.trailing" data-slot="list-item-trailing" class="inline-flex shrink-0 items-center gap-2 m3-label-small text-on-surface-variant [&>svg]:size-6">
        <slot name="trailing" />
      </span>
    </template>
  </Primitive>
</template>
