<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface DialogHeaderProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = defineProps<DialogHeaderProps>()
</script>

<template>
  <div data-slot="dialog-header" :class="cn(props.class)">
    <slot />
  </div>
</template>
