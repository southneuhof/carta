<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ComboboxItemIndicatorProps {
  forceMount?: boolean
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxItemIndicator as SdkIndicator } from '@ui-sdk/vue/combobox'
import Primitive from '../../lib/Primitive.vue'

const props = defineProps<ComboboxItemIndicatorProps>()
</script>

<template>
  <SdkIndicator :keep-mounted="forceMount" data-slot="combobox-item-indicator" aria-hidden="true" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'span'" :as-child="asChild" data-slot="combobox-item-indicator">
        <slot />
      </Primitive>
    </template>
  </SdkIndicator>
</template>
