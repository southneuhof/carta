<script lang="ts">
import type { ClassValue, LoadingIndicatorSize } from '@southneuhof/loom-m3-core'

export interface LoadingIndicatorProps {
  contained?: boolean
  size?: LoadingIndicatorSize
  label?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { bindOffscreenPause } from '@southneuhof/loom-m3-core/dom/offscreen-pause'
import { loadingIndicator } from '@southneuhof/loom-m3-core/icons'
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = withDefaults(defineProps<LoadingIndicatorProps>(), { size: 'md', label: 'Loading' })
const indicator = useTemplateRef<HTMLDivElement>('indicator')

let cleanup: (() => void) | undefined

onMounted(() => {
  if (indicator.value) cleanup = bindOffscreenPause(indicator.value)
})

onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div
    ref="indicator"
    role="progressbar"
    :aria-label="label"
    data-slot="loading-indicator"
    :data-contained="contained"
    :data-size="size"
    :class="cn(props.class)"
  >
    <svg v-bind="loadingIndicator.svg" data-slot="loading-indicator-shape" aria-hidden="true">
      <path v-bind="loadingIndicator.path" />
    </svg>
  </div>
</template>
