<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface ButtonGroupItemProps {
  value?: string
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ToggleGroupItem } from 'reka-ui'
import { computed, inject, useId } from 'vue'
import { actionBase, actionIcon, actionSizes, disabledAction, labelSizes } from '../../lib/action-classes'
import { cn } from '../../lib/cn'
import { buttonGroupContext, type ButtonGroupContext } from './context'

const props = defineProps<ButtonGroupItemProps>()
const group = inject<ButtonGroupContext>(buttonGroupContext, {
  variant: 'standard',
  size: 'sm',
  type: 'none',
  orientation: 'horizontal',
  disabled: false,
})
const id = useId()
const disabled = computed(() => props.disabled || group.disabled)
const itemProps = computed(() => group.type === 'none'
  ? { type: 'button', 'data-disabled': disabled.value ? '' : undefined }
  : { value: props.value ?? id })

const geometry = {
  xs: '[--m3-bg-inner:4px] [--m3-bg-padding-pressed:16px]',
  sm: '[--m3-bg-inner:4px] [--m3-bg-padding-pressed:20px]',
  md: '[--m3-bg-inner:8px] [--m3-bg-padding-pressed:30px]',
  lg: '[--m3-bg-inner:12px] [--m3-bg-padding-pressed:54px]',
  xl: '[--m3-bg-inner:12px] [--m3-bg-padding-pressed:70px]',
}
</script>

<template>
  <component
    :is="group.type === 'none' ? 'button' : ToggleGroupItem"
    v-bind="itemProps"
    :disabled="disabled"
    data-slot="button-group-item"
    :data-variant="group.variant"
    :data-size="group.size"
    :data-orientation="group.orientation"
    :class="cn(
      actionBase, actionSizes[group.size], labelSizes[group.size], geometry[group.size],
      disabled ? ['bg-on-surface/10', disabledAction]
        : 'bg-secondary-container text-on-secondary-container data-[state=on]:bg-primary data-[state=on]:text-on-primary',
      props.class,
    )"
  >
    <span v-if="$slots.leading" data-slot="button-group-item-icon" aria-hidden="true" :class="actionIcon">
      <slot name="leading" />
    </span>
    <slot />
    <span v-if="$slots.trailing" data-slot="button-group-item-icon" aria-hidden="true" :class="actionIcon">
      <slot name="trailing" />
    </span>
  </component>
</template>

<style scoped>
[data-slot='button-group-item'] {
  --m3-bg-radius-pressed: var(--m3-btn-radius-pressed);
}

[data-variant='standard'] {
  border-radius: var(--m3-btn-radius-round);
}

[data-variant='standard']:where([data-state='on']) {
  border-radius: var(--m3-btn-radius-square);
}

[data-variant='standard']:where(:enabled:active) {
  border-radius: var(--m3-bg-radius-pressed);
  padding-inline: var(--m3-bg-padding-pressed);
}

[data-variant='connected'] {
  --m3-bg-corner: var(--m3-bg-inner);
  border-start-start-radius: var(--m3-bg-corner);
  border-start-end-radius: var(--m3-bg-corner);
  border-end-start-radius: var(--m3-bg-corner);
  border-end-end-radius: var(--m3-bg-corner);
}

[data-variant='connected']:where([data-state='on']) {
  --m3-bg-corner: var(--m3-btn-radius-round);
}

[data-variant='connected']:where(:enabled:active) {
  --m3-bg-corner: var(--m3-bg-radius-pressed);
}

[data-variant='connected']:first-child {
  border-start-start-radius: var(--m3-btn-radius-round);
}

[data-variant='connected'][data-orientation='horizontal']:first-child,
[data-variant='connected'][data-orientation='vertical']:last-child {
  border-end-start-radius: var(--m3-btn-radius-round);
}

[data-variant='connected'][data-orientation='horizontal']:last-child,
[data-variant='connected'][data-orientation='vertical']:first-child {
  border-start-end-radius: var(--m3-btn-radius-round);
}

[data-variant='connected']:last-child {
  border-end-end-radius: var(--m3-btn-radius-round);
}
</style>
