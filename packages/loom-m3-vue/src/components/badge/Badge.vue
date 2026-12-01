<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface BadgeProps {
  count?: number
  max?: number
  label?: string
  showZero?: boolean
  dot?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { resolveBadgeState } from '@southneuhof/loom-m3-core/contracts'
import { computed, useSlots } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'

const props = defineProps<BadgeProps>()
const slots = useSlots()
const badge = computed(() => resolveBadgeState({ ...props, hasContent: Boolean(slots.default) }))
</script>

<template>
  <span
    v-if="badge.kind !== 'hidden'"
    data-slot="badge"
    :data-variant="badge.kind === 'dot' ? 'small' : 'large'"
    :class="cn(props.class)"
  >
    <template v-if="badge.kind === 'label' || badge.kind === 'count'">{{ badge.text }}</template>
    <slot v-else-if="badge.kind === 'slot'" />
  </span>
</template>
