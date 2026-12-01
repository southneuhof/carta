<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { ClassValue } from '@southneuhof/loom-m3-core'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ class?: ClassValue }>()
</script>

<template>
  <div data-menu-reveal>
    <div v-bind="$attrs" :class="cn(props.class)" data-menu-surface>
      <slot />
    </div>
  </div>
</template>
