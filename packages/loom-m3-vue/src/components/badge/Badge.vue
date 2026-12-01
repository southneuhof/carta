<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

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
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = withDefaults(defineProps<BadgeProps>(), { max: 999, showZero: false, dot: false })
</script>

<template>
  <span
    v-if="dot || label || $slots.default || (count !== undefined && (count !== 0 || showZero))"
    data-slot="badge"
    :data-variant="dot ? 'small' : 'large'"
    :class="cn(props.class)"
  >
    <template v-if="!dot">
      <template v-if="label !== undefined">{{ label }}</template>
      <slot v-else>{{ count !== undefined && count > max ? `${max}+` : String(count) }}</slot>
    </template>
  </span>
</template>
