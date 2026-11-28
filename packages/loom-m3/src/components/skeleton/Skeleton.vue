<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface SkeletonProps {
  shape?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full'
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<SkeletonProps>(), { shape: 'md' })

const shapes = {
  none: 'rounded-m3-none',
  xs: 'rounded-m3-xs',
  sm: 'rounded-m3-sm',
  md: 'rounded-m3-md',
  lg: 'rounded-m3-lg',
  xl: 'rounded-m3-xl',
  full: 'rounded-m3-full',
}
</script>

<template>
  <div
    aria-hidden="true"
    data-slot="skeleton"
    :data-shape="shape"
    :class="cn('animate-pulse bg-surface-container-highest', shapes[shape], props.class)"
  />
</template>
