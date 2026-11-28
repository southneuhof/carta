<script lang="ts">
import type { ActionShape, ActionSize, ActionTone, ActionVariant } from '../../lib/action-classes'
import type { ActionButtonProps } from '../../lib/use-action-button'

export interface ButtonProps extends ActionButtonProps {
  variant?: Exclude<ActionVariant, 'standard'>
  size?: ActionSize
  tone?: ActionTone
  shape?: ActionShape
}
</script>

<script setup lang="ts">
import { Primitive } from 'reka-ui'
import { actionBase, actionColor, actionIcon, actionRadius, actionSizes, labelSizes } from '../../lib/action-classes'
import { cn } from '../../lib/cn'
import { useActionButton } from '../../lib/use-action-button'

const props = withDefaults(defineProps<ButtonProps>(), {
  variant: 'filled',
  size: 'sm',
  tone: 'default',
  shape: 'round',
  toggle: false,
  disabled: false,
  as: 'button',
  asChild: false,
  type: 'button',
})
const selected = defineModel<boolean>('selected', { default: false })
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const { usesChild, isButton, onClick } = useActionButton(props, selected, (event) => emit('click', event))
</script>

<template>
  <Primitive
    :key="usesChild ? 'child' : 'element'"
    ref="primitive"
    :as="as"
    :as-child="asChild"
    v-bind="{
      type: isButton ? type : undefined,
      disabled: isButton && disabled ? true : undefined,
      'aria-disabled': !isButton && disabled ? true : undefined,
      'aria-pressed': toggle ? selected : undefined,
      onClick,
    }"
    data-slot="button"
    :data-variant="variant"
    :data-tone="tone === 'error' ? 'error' : undefined"
    :data-size="size"
    :data-shape="shape"
    :data-selected="toggle ? selected : undefined"
    :data-disabled="disabled ? '' : undefined"
    :class="cn(actionBase, actionSizes[size], labelSizes[size], actionColor(variant, disabled, toggle, selected, tone), actionRadius(shape, toggle && selected, disabled), props.class)"
  >
    <template v-if="!usesChild">
      <span v-if="$slots.leading" data-slot="button-icon" aria-hidden="true" :class="actionIcon">
        <slot name="leading" />
      </span>
      <slot />
      <span v-if="$slots.trailing" data-slot="button-icon" aria-hidden="true" :class="actionIcon">
        <slot name="trailing" />
      </span>
    </template>
    <slot v-else />
  </Primitive>
</template>
