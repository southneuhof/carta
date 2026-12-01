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
import { resolveToggleAttributes } from '@southneuhof/loom-m3-core/contracts'
import { computed } from 'vue'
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
const selection = computed(() => resolveToggleAttributes({
  toggle: props.toggle,
  selected: props.toggle ? selected.value : undefined,
}))
const emit = defineEmits<{ click: [event: MouseEvent] }>()

function click(event: MouseEvent) {
  if (props.toggle) selected.value = selection.value.nextSelected
  emit('click', event)
}
</script>

<template>
  <ActionControl
    slot-name="icon-button"
    :as="as"
    :href="href"
    :as-child="asChild"
    :disabled="disabled"
    :type="type"
    v-bind="{ 'aria-pressed': selection.attributes['aria-pressed'], 'aria-label': ariaLabel }"
    :data-selected="selection.attributes['data-selected']"
    :data-variant="variant"
    :tone="tone"
    :data-size="size"
    :data-width="width"
    :data-shape="shape"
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
