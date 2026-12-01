<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ComboboxLabelProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxGroupLabel as SdkPart } from '@ui-sdk/vue/combobox'
import Primitive from '../../lib/Primitive.vue'

const props = defineProps<ComboboxLabelProps>()
</script>

<template>
  <SdkPart data-slot="combobox-label" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'div'" :as-child="asChild" data-slot="combobox-label">
        <slot />
      </Primitive>
    </template>
  </SdkPart>
</template>
