<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface SelectSeparatorProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { SelectSeparator as SdkPart } from '@ui-sdk/vue/select'
import Primitive from '../../lib/Primitive.vue'

const props = defineProps<SelectSeparatorProps>()
</script>

<template>
  <SdkPart data-slot="select-separator" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'div'" :as-child="asChild" data-slot="select-separator">
        <slot />
      </Primitive>
    </template>
  </SdkPart>
</template>
