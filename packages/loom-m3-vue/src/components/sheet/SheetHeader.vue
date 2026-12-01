<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface SheetHeaderProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = defineProps<SheetHeaderProps>()
</script>

<template>
  <div data-slot="sheet-header" :class="cn(props.class)">
    <slot />
  </div>
</template>
