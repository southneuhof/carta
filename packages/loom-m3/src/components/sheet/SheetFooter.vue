<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface SheetFooterProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<SheetFooterProps>()
</script>

<template>
  <div data-slot="sheet-footer" :class="cn('mt-auto flex items-center justify-end gap-2 border-t border-outline-variant px-6 py-4', className)">
    <slot />
  </div>
</template>
