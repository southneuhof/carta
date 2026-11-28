<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface BadgeProps {
  count?: number
  max?: number
  label?: string
  showZero?: boolean
  dot?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<BadgeProps>(), { max: 999, showZero: false, dot: false })
</script>

<template>
  <span
    v-if="dot || label || $slots.default || (count !== undefined && (count !== 0 || showZero))"
    data-slot="badge"
    :data-variant="dot ? 'small' : 'large'"
    :class="cn(
      'rounded-m3-full bg-error',
      dot
        ? 'inline-block size-1.5'
        : 'inline-flex h-4 min-w-4 items-center justify-center px-1 m3-label-small text-on-error tabular-nums',
      props.class,
    )"
  >
    <template v-if="!dot">
      <template v-if="label !== undefined">{{ label }}</template>
      <slot v-else>{{ count !== undefined && count > max ? `${max}+` : String(count) }}</slot>
    </template>
  </span>
</template>
