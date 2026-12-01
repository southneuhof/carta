<script lang="ts">
import type { ClassValue, FieldVariant } from '@southneuhof/loom-m3-core'

export interface ComboboxAnchorProps {
  variant?: FieldVariant
  error?: boolean
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { computed, inject, provide } from 'vue'
import { asHTMLElement } from '../../lib/floating'
import { comboboxFieldKey, comboboxKey } from './context'

const props = withDefaults(defineProps<ComboboxAnchorProps>(), { variant: 'outlined' })
const root = inject(comboboxKey)
const field = computed(() => ({ invalid: props.error, disabled: props.disabled || Boolean(root?.disabled()) }))
provide(comboboxFieldKey, field)

function setAnchor(instance: unknown) {
  if (root) root.anchor.value = asHTMLElement(instance)
}
</script>

<template>
  <div
    :ref="setAnchor"
    data-slot="combobox-anchor"
    :data-variant="variant"
    :data-invalid="field.invalid || undefined"
    :data-disabled="field.disabled || undefined"
    :class="cn(props.class)"
  >
    <fieldset v-if="variant === 'outlined'" data-slot="combobox-outline" aria-hidden="true" />
    <span v-else data-slot="combobox-indicator" aria-hidden="true" />
    <slot />
  </div>
</template>
