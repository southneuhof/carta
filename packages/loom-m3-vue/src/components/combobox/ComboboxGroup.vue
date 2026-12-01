<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ComboboxGroupProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxGroup as SdkPart } from '@ui-sdk/vue/combobox'
import Primitive from '../../lib/Primitive.vue'

const props = defineProps<ComboboxGroupProps>()
</script>

<template>
  <SdkPart data-slot="combobox-group" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'div'" :as-child="asChild" data-slot="combobox-group">
        <slot />
      </Primitive>
    </template>
  </SdkPart>
</template>
