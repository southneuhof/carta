<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { TabValue } from './context'

export interface TabsTriggerProps {
  value: TabValue
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { TabsTab as Root } from '@ui-sdk/vue/tabs'
import Primitive from '../../lib/Primitive.vue'
import { tabKey } from './context'
import { useRipple } from '../../lib/useRipple'

const props = withDefaults(defineProps<TabsTriggerProps>(), { as: 'button' })

function triggerAttributes(part: Record<string, unknown>): Record<string, unknown> {
  return { ...part, disabled: props.disabled || undefined }
}

useRipple()
</script>

<template>
  <Root :value="tabKey(value)" :disabled="disabled" :class="cn(props.class)">
    <template #render="{ props: part, state }">
      <Primitive
        :as="as"
        :as-child="asChild"
        v-bind="triggerAttributes(part)"
        data-slot="tabs-trigger"
        :data-state="state.selected ? 'active' : 'inactive'"
      >
        <span v-if="$slots.icon && !asChild && as !== 'template'" data-slot="tabs-trigger-icon" aria-hidden="true">
          <slot name="icon" />
        </span>
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
