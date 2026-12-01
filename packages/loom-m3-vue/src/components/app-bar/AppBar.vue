<script lang="ts">
import type { AppBarVariant, ClassValue } from '@southneuhof/loom-m3-core'

export interface AppBarProps {
  variant?: AppBarVariant
  title?: string
  subtitle?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { bindAppBarScroll } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { useTemplateRef, watch } from 'vue'

const props = withDefaults(defineProps<AppBarProps>(), { variant: 'small' })
defineSlots<{
  title?: () => unknown
  subtitle?: () => unknown
  navigation?: () => unknown
  actions?: () => unknown
  search?: () => unknown
}>()

const bar = useTemplateRef<HTMLElement>('bar')
watch([bar, () => props.variant], ([element], _, cleanup) => {
  if (element) cleanup(bindAppBarScroll(element))
}, { flush: 'post' })
</script>

<template>
  <header ref="bar" data-slot="app-bar" :data-variant="variant" :class="cn(props.class)">
    <div v-if="$slots.navigation" data-slot="app-bar-navigation"><slot name="navigation" /></div>
    <div v-if="variant === 'search' && $slots.search" data-slot="app-bar-search"><slot name="search" /></div>
    <div v-else data-slot="app-bar-heading">
      <div v-if="title || $slots.title" data-slot="app-bar-title"><slot name="title">{{ title }}</slot></div>
      <div v-if="subtitle || $slots.subtitle" data-slot="app-bar-subtitle"><slot name="subtitle">{{ subtitle }}</slot></div>
    </div>
    <div v-if="$slots.actions" data-slot="app-bar-actions"><slot name="actions" /></div>
  </header>
</template>
