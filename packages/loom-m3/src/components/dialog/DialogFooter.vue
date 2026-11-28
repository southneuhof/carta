<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface DialogFooterProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<DialogFooterProps>()
</script>

<template>
  <div data-slot="dialog-footer" :class="cn('flex items-center justify-end gap-2 pt-2', className)">
    <slot />
  </div>
</template>
