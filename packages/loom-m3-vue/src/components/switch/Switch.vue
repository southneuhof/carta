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
import { Switch as SdkSwitch, SwitchThumb } from '@ui-sdk/vue/switch'
import { computed, useId } from 'vue'
import type { FunctionalComponent } from 'vue'
import { cn } from '@southneuhof/loom-m3-core'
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
        <span v-if="modelValue && (showIcons || $slots['thumb-on-icon'])" data-slot="switch-thumb-on-icon">
          <slot name="thumb-on-icon">
            <svg data-slot="switch-check" viewBox="0 -960 960 960" width="16" height="16" fill="currentColor">
              <path data-slot="switch-check-glyph" d="m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z" />
            </svg>
          </slot>
        </span>
        <span v-else-if="!modelValue && (showIcons || $slots['thumb-off-icon'])" data-slot="switch-thumb-off-icon">
          <slot name="thumb-off-icon">
            <svg data-slot="switch-close" viewBox="0 -960 960 960" width="16" height="16" fill="currentColor">
              <path data-slot="switch-close-glyph" d="M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z" />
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
