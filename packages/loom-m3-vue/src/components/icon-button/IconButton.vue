<script lang="ts">
import type { ActionShape, ActionSize, ActionTone, IconButtonVariant, IconButtonWidth } from '@southneuhof/loom-m3-core'
import type { ActionButtonProps } from '../../lib/ActionControl.vue'

export interface IconButtonProps extends ActionButtonProps {
  variant?: IconButtonVariant
  size?: ActionSize
  tone?: ActionTone
  width?: IconButtonWidth
  shape?: ActionShape
  ariaLabel?: string
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import ActionControl from '../../lib/ActionControl.vue'

const props = withDefaults(defineProps<IconButtonProps>(), {
  variant: 'standard',
  size: 'sm',
  tone: 'default',
  width: 'default',
  shape: 'round',
})
const selected = defineModel<boolean>('selected', { default: false })
const emit = defineEmits<{ click: [event: MouseEvent] }>()

function click(event: MouseEvent) {
  if (props.toggle) selected.value = !selected.value
  emit('click', event)
}
</script>

<template>
  <ActionControl
    slot-name="icon-button"
    :as="as"
    :as-child="asChild"
    :disabled="disabled"
    :type="type"
    v-bind="{ 'aria-label': ariaLabel, 'aria-pressed': toggle ? selected : undefined }"
    :data-variant="variant"
    :data-tone="tone === 'error' ? 'error' : undefined"
    :data-size="size"
    :data-width="width"
    :data-shape="shape"
    :data-selected="toggle ? selected : undefined"
    :class="cn(props.class)"
    @click="click"
  >
    <slot
      v-if="asChild || as === 'template'"
      :name="toggle && selected && $slots.selected ? 'selected' : 'default'"
    />
    <template v-else-if="toggle && $slots.selected">
      <span data-slot="icon-button-icon" data-action-default aria-hidden="true"><slot /></span>
      <span data-slot="icon-button-icon" data-action-selected aria-hidden="true"><slot name="selected" /></span>
    </template>
    <span v-else data-slot="icon-button-icon" aria-hidden="true"><slot /></span>
  </ActionControl>
</template>
