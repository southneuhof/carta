<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface SheetFooterProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = defineProps<SheetFooterProps>()
</script>

<template>
  <div data-slot="sheet-footer" :class="cn(props.class)">
    <slot />
  </div>
</template>
