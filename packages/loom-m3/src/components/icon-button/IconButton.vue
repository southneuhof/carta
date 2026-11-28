<script lang="ts">
import type { ActionShape, ActionSize, ActionTone, ActionVariant } from '../../lib/action-classes'
import type { ActionButtonProps } from '../../lib/use-action-button'

type IconButtonWidth = 'narrow' | 'default' | 'wide'

export interface IconButtonProps extends ActionButtonProps {
  variant?: Exclude<ActionVariant, 'elevated' | 'text'>
  size?: ActionSize
  tone?: ActionTone
  width?: IconButtonWidth
  shape?: ActionShape
  ariaLabel?: string
}
</script>

<script setup lang="ts">
import { Primitive } from 'reka-ui'
import { actionBase, actionColor, actionIcon, actionRadius, actionSizes } from '../../lib/action-classes'
import { cn } from '../../lib/cn'
import { useActionButton } from '../../lib/use-action-button'

const props = withDefaults(defineProps<IconButtonProps>(), {
  variant: 'standard',
  size: 'sm',
  tone: 'default',
  width: 'default',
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

const widths = {
  xs: { narrow: '[--m3-btn-width:--spacing(7)]', default: '', wide: '[--m3-btn-width:--spacing(10)]' },
  sm: { narrow: '[--m3-btn-width:--spacing(8)]', default: '', wide: '[--m3-btn-width:--spacing(13)]' },
  md: { narrow: '[--m3-btn-width:--spacing(12)]', default: '', wide: '[--m3-btn-width:--spacing(18)]' },
  lg: { narrow: '[--m3-btn-width:--spacing(16)]', default: '', wide: '[--m3-btn-width:--spacing(32)]' },
  xl: { narrow: '[--m3-btn-width:--spacing(26)]', default: '', wide: '[--m3-btn-width:--spacing(46)]' },
} satisfies Record<ActionSize, Record<IconButtonWidth, string>>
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
      'aria-label': ariaLabel,
      'aria-pressed': toggle ? selected : undefined,
      onClick,
    }"
    data-slot="icon-button"
    :data-variant="variant"
    :data-tone="tone === 'error' ? 'error' : undefined"
    :data-size="size"
    :data-width="width"
    :data-shape="shape"
    :data-selected="toggle ? selected : undefined"
    :data-disabled="disabled ? '' : undefined"
    :class="cn(actionBase, actionSizes[size], 'w-(--m3-btn-width)', widths[size][width], actionColor(variant, disabled, toggle, selected, tone), actionRadius(shape, toggle && selected, disabled), props.class)"
  >
    <slot v-if="usesChild" :name="toggle && selected && $slots.selected ? 'selected' : 'default'" />
    <span v-else data-slot="icon-button-icon" aria-hidden="true" :class="actionIcon">
      <slot v-if="toggle && selected && $slots.selected" name="selected" />
      <slot v-else />
    </span>
  </Primitive>
</template>
