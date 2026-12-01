<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'

export interface SwitchProps {
  disabled?: boolean
  required?: boolean
  name?: string
  value?: string
  id?: string
  label?: string
  showIcons?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { check, close } from '@southneuhof/loom-m3-core/icons'
import { Switch as SdkSwitch, SwitchThumb } from '@ui-sdk/vue/switch'
import { computed, useId } from 'vue'
import type { FunctionalComponent } from 'vue'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = defineProps<SwitchProps>()
const slots = defineSlots<{
  default?: () => unknown
  'thumb-on-icon'?: () => unknown
  'thumb-off-icon'?: () => unknown
}>()
const modelValue = defineModel<boolean>({ default: false })
const uid = useId()
const switchId = computed(() => props.id ?? `switch-${uid}`)
const hasLabel = computed(() => Boolean(props.label || slots.default))
const fieldChildren: FunctionalComponent = (_, { slots }) => slots.default?.()

function toggleFromEnter(event: KeyboardEvent) {
  if (!event.repeat && event.currentTarget instanceof HTMLElement) event.currentTarget.click()
}

useRipple()
</script>

<template>
  <component :is="hasLabel ? 'div' : fieldChildren" :data-slot="hasLabel ? 'switch-field' : undefined">
    <SdkSwitch
      v-bind="$attrs"
      :id="switchId"
      v-model="modelValue"
      :disabled="disabled"
      :required="required"
      :name="name"
      :value="value"
      data-slot="switch"
      :data-state="modelValue ? 'checked' : 'unchecked'"
      :class="cn(props.class)"
      @keydown.enter.prevent="toggleFromEnter"
    >
      <SwitchThumb
        data-slot="switch-thumb"
        v-bind="{ 'aria-hidden': true }"
        :data-icon="showIcons || Boolean($slots['thumb-off-icon'])"
      >
        <span
          data-slot="switch-thumb-shape"
        />
        <span v-if="showIcons || $slots['thumb-on-icon']" data-slot="switch-thumb-on-icon">
          <slot name="thumb-on-icon">
            <svg v-bind="check.svg" data-slot="switch-check" width="16" height="16">
              <path v-bind="check.path" data-slot="switch-check-glyph" />
            </svg>
          </slot>
        </span>
        <span v-if="showIcons || $slots['thumb-off-icon']" data-slot="switch-thumb-off-icon">
          <slot name="thumb-off-icon">
            <svg v-bind="close.svg" data-slot="switch-close" width="16" height="16">
              <path v-bind="close.path" data-slot="switch-close-glyph" />
            </svg>
          </slot>
        </span>
      </SwitchThumb>
    </SdkSwitch>
    <label v-if="hasLabel" :for="switchId" data-slot="switch-label">
      <slot>{{ label }}</slot>
    </label>
  </component>
</template>
