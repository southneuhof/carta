<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface SelectLabelProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { SelectGroupLabel as SdkPart } from '@ui-sdk/vue/select'
import Primitive from '../../lib/Primitive.vue'

const props = defineProps<SelectLabelProps>()
</script>

<template>
  <SdkPart data-slot="select-label" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'div'" :as-child="asChild" data-slot="select-label">
        <slot />
      </Primitive>
    </template>
  </SdkPart>
</template>
