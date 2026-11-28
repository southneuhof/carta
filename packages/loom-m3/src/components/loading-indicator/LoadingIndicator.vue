<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface LoadingIndicatorProps {
  contained?: boolean
  size?: 'sm' | 'md' | 'lg'
  label?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<LoadingIndicatorProps>(), { size: 'md', label: 'Loading' })
const sizes = { sm: 'size-9', md: 'size-12', lg: 'size-16' }
</script>

<template>
  <div
    role="progressbar"
    :aria-label="label"
    data-slot="loading-indicator"
    :data-contained="contained"
    :class="cn(
      'inline-grid shrink-0 place-items-center',
      sizes[size],
      contained ? 'rounded-full bg-primary-container text-on-primary-container' : 'text-primary',
      props.class,
    )"
  >
    <svg
      data-slot="loading-indicator-shape"
      viewBox="0 0 48 48"
      fill="currentColor"
      aria-hidden="true"
      :class="contained ? 'size-3/4' : 'size-full'"
    >
      <path
        d="M24 4C29 4 28 13 33 15C38 17 44 19 44 24C44 29 35 28 33 33C31 38 29 44 24 44C19 44 20 35 15 33C10 31 4 29 4 24C4 19 13 20 15 15C17 10 19 4 24 4Z"
      />
    </svg>
  </div>
</template>

<style scoped>
svg {
  animation: loading-rotate 4.8s linear infinite;
}

path {
  transform-origin: center;
  animation: loading-shape 2.4s ease-in-out infinite;
}

@keyframes loading-rotate {
  to { transform: rotate(1turn); }
}

@keyframes loading-shape {
  0%, 100% {
    d: path("M24 4C29 4 28 13 33 15C38 17 44 19 44 24C44 29 35 28 33 33C31 38 29 44 24 44C19 44 20 35 15 33C10 31 4 29 4 24C4 19 13 20 15 15C17 10 19 4 24 4Z");
    transform: scale(.9);
  }

  33% {
    d: path("M24 11C29 1 44 4 40 16C39 20 37 22 37 24C47 29 44 44 32 40C28 39 26 37 24 37C19 47 4 44 8 32C9 28 11 26 11 24C1 19 4 4 16 8C20 9 22 11 24 11Z");
    transform: scale(1);
  }

  66% {
    d: path("M24 13C31 13 33 13 37 14C42 15 45 19 45 24C45 29 42 33 37 34C33 35 31 35 24 35C17 35 15 35 11 34C6 33 3 29 3 24C3 19 6 15 11 14C15 13 17 13 24 13Z");
    transform: scale(.95);
  }
}

@media (prefers-reduced-motion: reduce) {
  svg, path { animation: none; }
}
</style>
