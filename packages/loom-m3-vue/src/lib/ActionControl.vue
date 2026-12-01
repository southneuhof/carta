<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ActionControlProps {
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  type?: 'button' | 'submit' | 'reset'
  class?: ClassValue
}

export interface ActionButtonProps extends ActionControlProps {
  toggle?: boolean
}
</script>

<script setup lang="ts">
import { Button as SdkButton } from '@ui-sdk/vue/button'
import { onMounted, onUpdated, ref, useTemplateRef } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import Primitive from './Primitive.vue'
import { useRipple } from './useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Omit<ActionControlProps, 'class'> & {
  slotName: 'button' | 'icon-button' | 'fab' | 'navigation-rail-item' | 'navigation-bar-item'
}>(), {
  as: 'button',
  type: 'button',
})
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const control = useTemplateRef<ComponentPublicInstance>('control')
const isLink = ref(false)

function readElement() {
  const element: unknown = control.value?.$el
  isLink.value = element instanceof HTMLAnchorElement && element.hasAttribute('href')
}

onMounted(readElement)
onUpdated(readElement)

function blockDisabledClick(event: MouseEvent) {
  if (!props.disabled) return
  event.preventDefault()
  event.stopImmediatePropagation()
}

useRipple()
</script>

<template>
  <SdkButton
    v-bind="$attrs"
    :disabled="disabled"
    :focusable-when-disabled="isLink"
    :type="type"
    @click="emit('click', $event)"
  >
    <template #render="{ props: bindings }">
      <Primitive
        ref="control"
        v-bind="{ ...bindings, onClickCapture: blockDisabledClick }"
        :as="as"
        :as-child="asChild"
        :data-slot="slotName"
        :data-m3-action="slotName"
      >
        <slot />
      </Primitive>
    </template>
  </SdkButton>
</template>
