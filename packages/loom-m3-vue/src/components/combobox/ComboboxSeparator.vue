<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ComboboxSeparatorProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxSeparator as SdkPart } from '@ui-sdk/vue/combobox'
import Primitive from '../../lib/Primitive.vue'

const props = defineProps<ComboboxSeparatorProps>()
</script>

<template>
  <SdkPart data-slot="combobox-separator" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'div'" :as-child="asChild" data-slot="combobox-separator">
        <slot />
      </Primitive>
    </template>
  </SdkPart>
</template>
