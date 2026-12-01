<script lang="ts">
import type { ActionTone, ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ActionControlProps {
  href?: string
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
import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
import { Button as SdkButton } from '@ui-sdk/vue/button'
import { computed, onMounted, onUpdated, ref, useTemplateRef } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import Primitive from './Primitive.vue'
import { useRipple } from './useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Omit<ActionControlProps, 'class'> & {
  tone?: ActionTone
  slotName: 'button' | 'icon-button' | 'fab' | 'navigation-rail-item' | 'navigation-bar-item'
}>(), {
  type: 'button',
})
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const control = useTemplateRef<ComponentPublicInstance>('control')
const isLink = ref(false)
const action = computed(() => resolveActionAttributes(props))
const childHost = computed(() => props.asChild || action.value.tag === 'template')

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
    v-bind="{ ...$attrs, href }"
    :disabled="disabled"
    :focusable-when-disabled="isLink"
    :type="type"
    @click="emit('click', $event)"
  >
    <template #render="{ props: bindings }">
      <Primitive
        ref="control"
        v-bind="{
          ...bindings,
          ...(!childHost && typeof action.tag === 'string' ? {
            href: action.attributes.href,
            type: action.attributes.type,
            disabled: action.tag === 'button' ? action.attributes.disabled ?? bindings.disabled : undefined,
            role: $attrs.role ?? action.attributes.role ?? bindings.role,
            'aria-disabled': $attrs['aria-disabled'] ?? action.attributes['aria-disabled'] ?? bindings['aria-disabled'],
          } : {}),
          onClickCapture: blockDisabledClick,
        }"
        :as="action.tag"
        :data-tone="tone === undefined ? $attrs['data-tone'] : action.attributes['data-tone']"
        :as-child="asChild"
        :disable-link="disabled"
        :data-slot="slotName"
        :data-m3-action="slotName"
      >
        <slot />
      </Primitive>
    </template>
  </SdkButton>
</template>
