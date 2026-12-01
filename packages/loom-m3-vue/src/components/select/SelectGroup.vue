<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface SelectGroupProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { SelectGroup as SdkPart } from '@ui-sdk/vue/select'
import Primitive from '../../lib/Primitive.vue'

const props = defineProps<SelectGroupProps>()
</script>

<template>
  <SdkPart data-slot="select-group" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as ?? 'div'" :as-child="asChild" data-slot="select-group">
        <slot />
      </Primitive>
    </template>
  </SdkPart>
</template>
