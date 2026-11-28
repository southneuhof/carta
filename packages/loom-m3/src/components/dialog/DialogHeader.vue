<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface DialogHeaderProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<DialogHeaderProps>()
</script>

<template>
  <div data-slot="dialog-header" :class="cn('flex flex-col gap-4', className)">
    <slot />
  </div>
</template>
