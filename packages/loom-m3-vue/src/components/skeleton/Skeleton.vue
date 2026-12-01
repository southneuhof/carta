<script lang="ts">
import type { ClassValue, SkeletonShape } from '@southneuhof/loom-m3-core'

export interface SkeletonProps {
  shape?: SkeletonShape
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = withDefaults(defineProps<SkeletonProps>(), { shape: 'md' })
</script>

<template>
  <div
    aria-hidden="true"
    data-slot="skeleton"
    :data-shape="shape"
    :class="cn(props.class)"
  />
</template>
