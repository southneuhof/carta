<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface SelectValueProps {
  placeholder?: string
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { SelectValue as SdkValue } from '@ui-sdk/vue/select'
import Primitive from '../../lib/Primitive.vue'

const props = defineProps<SelectValueProps>()
</script>

<template>
  <SdkValue :placeholder="placeholder" data-slot="select-value" :class="cn(props.class)">
    <template #render="{ props: bindings, children }">
      <Primitive v-bind="bindings" :as="as ?? 'span'" :as-child="asChild" data-slot="select-value">
        <slot><component :is="children" /></slot>
      </Primitive>
    </template>
  </SdkValue>
</template>
