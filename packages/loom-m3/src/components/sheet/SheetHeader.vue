<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface SheetHeaderProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '../../lib/cn'

const { class: className, ...props } = defineProps<SheetHeaderProps>()
</script>

<template>
  <div data-slot="sheet-header" :class="cn('px-6 pt-6 pb-3 flex flex-col gap-1', className)">
    <slot />
  </div>
</template>
