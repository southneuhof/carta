<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface LoadingIndicatorProps {
  contained?: boolean
  size?: 'sm' | 'md' | 'lg'
  label?: string
  class?: ClassValue
}

let visibilityObserver: IntersectionObserver | undefined
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { cn } from '../../lib/cn'

const props = withDefaults(defineProps<LoadingIndicatorProps>(), { size: 'md', label: 'Loading' })
const sizes = { sm: 'size-9', md: 'size-12', lg: 'size-16' }
const indicator = useTemplateRef<HTMLDivElement>('indicator')

onMounted(() => {
  if (!indicator.value || typeof IntersectionObserver === 'undefined') return
  visibilityObserver ??= new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      target.toggleAttribute('data-offscreen', !isIntersecting)
    }
  })
  visibilityObserver.observe(indicator.value)
})

onBeforeUnmount(() => {
  if (indicator.value) visibilityObserver?.unobserve(indicator.value)
})
</script>

<template>
  <div
    ref="indicator"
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

<style src="./loading-indicator.css"></style>
