<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface DialogFooterProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = defineProps<DialogFooterProps>()
</script>

<template>
  <div data-slot="dialog-footer" :class="cn(props.class)">
    <slot />
  </div>
</template>
