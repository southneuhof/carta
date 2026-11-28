<script lang="ts">
import type { ComboboxTriggerProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ComboboxTriggerProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ComboboxTrigger, injectComboboxRootContext, useForwardProps } from 'reka-ui'
import { inject } from 'vue'
import { cn } from '../../lib/cn'
import { fastSpatial } from '../../lib/field-classes'
import { comboboxFieldContext } from './ComboboxAnchor.vue'

const { class: className, ...props } = defineProps<ComboboxTriggerProps>()
const forwarded = useForwardProps(props)
const field = inject(comboboxFieldContext, undefined)
const root = injectComboboxRootContext()
</script>

<template>
  <ComboboxTrigger
    v-bind="forwarded"
    :disabled="props.disabled || field?.disabled || root.disabled.value"
    data-slot="combobox-trigger"
    :class="cn('group/combobox-trigger inline-grid size-8 shrink-0 place-items-center rounded-full text-on-surface-variant m3-state-layer m3-focus-ring enabled:cursor-pointer disabled:text-on-surface/38', className)"
  >
    <span
      data-slot="combobox-trigger-icon"
      aria-hidden="true"
      :class="cn('inline-flex transition-[rotate] group-data-[state=open]/combobox-trigger:rotate-180 [&>svg]:size-6', fastSpatial)"
    >
      <slot name="icon">
        <svg data-slot="combobox-chevron" viewBox="0 -960 960 960" width="24" height="24" fill="currentColor">
          <path data-slot="combobox-chevron-glyph" d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
        </svg>
      </slot>
    </span>
  </ComboboxTrigger>
</template>
