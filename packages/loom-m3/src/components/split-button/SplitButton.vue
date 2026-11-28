<script lang="ts">
import type { ActionSize, ActionTone, ActionVariant } from '../../lib/action-classes'
import type { ClassValue } from '../../lib/cn'
import type { MenuLayout } from '../../lib/menu-classes'

export interface SplitButtonProps {
  variant?: Exclude<ActionVariant, 'text' | 'standard'>
  size?: ActionSize
  tone?: ActionTone
  disabled?: boolean
  menuAriaLabel?: string
  menuEnabled?: boolean
  menuLayout?: MenuLayout
  menuVibrant?: boolean
  align?: 'start' | 'center' | 'end'
  sideOffset?: number
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { DropdownMenuContent, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger, Primitive } from 'reka-ui'
import { computed } from 'vue'
import { actionBase, actionColor, actionIcon, actionSizes, labelSizes } from '../../lib/action-classes'
import { cn } from '../../lib/cn'
import { menuContent, menuSurfaceName } from '../../lib/menu-classes'

const props = withDefaults(defineProps<SplitButtonProps>(), {
  variant: 'filled',
  size: 'sm',
  tone: 'default',
  disabled: false,
  menuAriaLabel: 'More options',
  menuEnabled: true,
  menuLayout: 'standard',
  menuVibrant: false,
  align: 'end',
  sideOffset: 4,
})
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ click: [event: MouseEvent] }>()

const widths = {
  xs: '',
  sm: '',
  md: '',
  lg: '[--m3-btn-width:--spacing(18)]',
  xl: '[--m3-btn-width:--spacing(22)]',
}
const segmentClass = computed(() => cn(actionBase, actionSizes[props.size], actionColor(props.variant, props.disabled, false, false, props.tone)))
</script>

<template>
  <DropdownMenuRoot v-model:open="open">
    <div
      data-slot="split-button"
      :data-variant="variant"
      :data-tone="tone === 'error' ? 'error' : undefined"
      :data-size="size"
      :class="cn('inline-flex items-center gap-[2px]', size === 'lg' || size === 'xl' ? '[--m3-split-inner:8px]' : '[--m3-split-inner:4px]', props.class)"
    >
      <Primitive v-if="$slots.primary" as-child data-slot="split-button-leading" :data-disabled="disabled ? '' : undefined">
        <slot name="primary" :class="cn(segmentClass, labelSizes[size])" />
      </Primitive>
      <button
        v-else
        type="button"
        data-slot="split-button-leading"
        :data-disabled="disabled ? '' : undefined"
        :disabled="disabled"
        :class="cn(segmentClass, labelSizes[size])"
        @click="!disabled && emit('click', $event)"
      >
        <span v-if="$slots.leading" data-slot="split-button-leading-icon" aria-hidden="true" :class="actionIcon">
          <slot name="leading" />
        </span>
        <slot />
      </button>

      <component
        :is="menuEnabled ? DropdownMenuTrigger : Primitive"
        :as-child="Boolean($slots.trailing)"
        as="button"
        data-slot="split-button-trailing"
        :disabled="disabled"
        v-bind="{ type: 'button', 'aria-label': menuAriaLabel }"
        :class="!$slots.trailing ? cn(segmentClass, 'w-(--m3-btn-width)', widths[size]) : undefined"
      >
        <slot v-if="$slots.trailing" name="trailing" :class="cn(segmentClass, 'w-(--m3-btn-width)', widths[size])" />
        <span v-else data-slot="split-button-trailing-icon" aria-hidden="true" :class="actionIcon">
          <slot name="trailing-icon">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 14.975q-.2 0-.375-.062T11.3 14.7l-4.6-4.6q-.275-.275-.275-.7t.275-.7t.7-.275t.7.275l3.9 3.9l3.9-3.9q.275-.275.7-.275t.7.275t.275.7t-.275.7l-4.6 4.6q-.15.15-.325.213t-.375.062" />
            </svg>
          </slot>
        </span>
      </component>

      <DropdownMenuPortal v-if="menuEnabled">
        <DropdownMenuContent
          data-slot="split-button-menu"
          :data-surface="menuSurfaceName(menuLayout, menuVibrant)"
          :align="align"
          :side-offset="sideOffset"
          :class="cn(menuContent(menuLayout, menuVibrant))"
        >
          <slot name="menu" />
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </div>
  </DropdownMenuRoot>
</template>

<style scoped>
[data-slot='split-button-leading'],
[data-slot='split-button-trailing'] {
  --m3-split-corner: var(--m3-split-inner);
}

[data-slot='split-button-leading'] {
  border-start-start-radius: var(--m3-btn-radius-round);
  border-end-start-radius: var(--m3-btn-radius-round);
  border-start-end-radius: var(--m3-split-corner);
  border-end-end-radius: var(--m3-split-corner);
}

[data-slot='split-button-trailing'] {
  border-start-end-radius: var(--m3-btn-radius-round);
  border-end-end-radius: var(--m3-btn-radius-round);
  border-start-start-radius: var(--m3-split-corner);
  border-end-start-radius: var(--m3-split-corner);
}

:is([data-slot='split-button-leading'], [data-slot='split-button-trailing']):enabled:active {
  --m3-split-corner: var(--m3-btn-radius-pressed);
}

[data-slot='split-button-trailing'][data-state='open'] {
  --m3-split-corner: var(--m3-btn-radius-round);
}

[data-slot='split-button-trailing-icon'] {
  transition: transform var(--m3-action-spatial);
}

[data-slot='split-button-trailing'][data-state='open'] > [data-slot='split-button-trailing-icon'] {
  transform: rotate(180deg);
}
</style>
