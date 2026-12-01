<script lang="ts">
import type { ActionShape, ActionSize, ActionTone, ButtonVariant } from '@southneuhof/loom-m3-core'
import type { ActionButtonProps } from '../../lib/ActionControl.vue'

export interface ButtonProps extends ActionButtonProps {
  variant?: ButtonVariant
  size?: ActionSize
  tone?: ActionTone
  shape?: ActionShape
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import ActionControl from '../../lib/ActionControl.vue'

const props = withDefaults(defineProps<ButtonProps>(), {
  variant: 'filled',
  size: 'sm',
  tone: 'default',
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
    slot-name="button"
    :as="as"
    :as-child="asChild"
    :disabled="disabled"
    :type="type"
    v-bind="{ 'aria-pressed': toggle ? selected : undefined }"
    :data-variant="variant"
    :data-tone="tone === 'error' ? 'error' : undefined"
    :data-size="size"
    :data-shape="shape"
    :data-selected="toggle ? selected : undefined"
    :class="cn(props.class)"
    @click="click"
  >
    <slot v-if="asChild || as === 'template'" />
    <template v-else>
      <span v-if="$slots.leading" data-slot="button-icon" aria-hidden="true">
        <slot name="leading" />
      </span>
      <slot />
      <span v-if="$slots.trailing" data-slot="button-icon" aria-hidden="true">
        <slot name="trailing" />
      </span>
    </template>
  </ActionControl>
</template>
