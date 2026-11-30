<script lang="ts">
import type { Component } from 'vue'

export interface ToolbarButtonProps {
  as?: string | Component
  asChild?: boolean
  disabled?: boolean
}
</script>

<script setup lang="ts">
import { ToolbarButton as Root } from '@ui-sdk/vue/toolbar'
import Primitive from '../../lib/Primitive.vue'
import { useRipple } from '../../lib/useRipple'

const props = withDefaults(defineProps<ToolbarButtonProps>(), { as: 'button' })

useRipple()
</script>

<template>
  <Root :disabled="props.disabled">
    <template #render="{ props: bindings }">
      <Primitive :as="as" :as-child="asChild" v-bind="bindings" data-slot="toolbar-button">
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
