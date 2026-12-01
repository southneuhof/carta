<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface PopoverCloseProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { PopoverClose as Root } from '@ui-sdk/vue/popover'
import { mergeProps } from 'vue'
import Primitive from '../../lib/Primitive.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<PopoverCloseProps>(), { as: 'button' })

</script>

<template>
  <Root>
    <template #render="{ props: bindings }">
      <Primitive
        v-bind="mergeProps(bindings, $attrs)"
        :as="as"
        :as-child="asChild"
        :data-slot="$attrs['data-slot'] ?? 'popover-close'"
        :class="cn(props.class)"
      >
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
