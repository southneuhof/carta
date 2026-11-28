<script lang="ts">
import type { ClassValue } from '../../lib/cn'
import type { ChipSelection } from './context'

export interface ChipGroupProps {
  selection?: ChipSelection
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { provide, toRefs } from 'vue'
import { cn } from '../../lib/cn'
import { chipGroupContext } from './context'

const props = withDefaults(defineProps<ChipGroupProps>(), { selection: 'none' })
const modelValue = defineModel<string | string[] | undefined>({ default: undefined })
const { selection, disabled } = toRefs(props)
provide(chipGroupContext, { selection, disabled, modelValue })
</script>

<template>
  <div role="group" data-slot="chip-group" :aria-disabled="disabled || undefined" :class="cn('flex flex-wrap items-center gap-2', props.class)">
    <slot />
  </div>
</template>
