<script lang="ts">
import type { ChipSelection, ClassValue } from '@southneuhof/loom-m3-core'

export interface ChipGroupProps {
  selection?: ChipSelection
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { provide, toRefs } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { chipGroupContext } from './context'

const props = withDefaults(defineProps<ChipGroupProps>(), { selection: 'none' })
const modelValue = defineModel<string | string[] | undefined>({ default: undefined })
const { selection, disabled } = toRefs(props)
provide(chipGroupContext, { selection, disabled, modelValue })
</script>

<template>
  <div role="group" data-slot="chip-group" :aria-disabled="disabled || undefined" :data-disabled="disabled || undefined" :class="cn(props.class)">
    <slot />
  </div>
</template>
