<script lang="ts">
import type { ActionSize, ActionTone, Alignment, ClassValue, MenuLayout, SplitButtonVariant } from '@southneuhof/loom-m3-core'

export interface SplitButtonProps {
  variant?: SplitButtonVariant
  size?: ActionSize
  tone?: ActionTone
  disabled?: boolean
  menuAriaLabel?: string
  menuEnabled?: boolean
  menuLayout?: MenuLayout
  menuVibrant?: boolean
  align?: Alignment
  sideOffset?: number
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { computed } from 'vue'
import Button from '../button/Button.vue'
import { Menu, MenuContent, MenuTrigger } from '../menu'
import Primitive from '../../lib/Primitive.vue'

const props = withDefaults(defineProps<SplitButtonProps>(), {
  variant: 'filled',
  size: 'sm',
  tone: 'default',
  menuAriaLabel: 'More options',
  menuEnabled: true,
  menuLayout: 'standard',
  align: 'end',
  sideOffset: 4,
})
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const menuAttributes = computed(() => ({ 'aria-label': props.menuAriaLabel }))
const segmentClass = 'm3-state-layer m3-focus-ring m3-touch-target'
</script>

<template>
  <Menu v-model:open="open">
    <div
      data-slot="split-button"
      :data-variant="variant"
      :data-tone="tone"
      :data-size="size"
      :data-disabled="disabled || undefined"
      :class="cn(props.class)"
    >
      <Button
        :variant="variant"
        :size="size"
        :tone="tone"
        :disabled="disabled"
        as-child
        @click="emit('click', $event)"
      >
        <Primitive v-if="$slots.primary" as-child data-slot="split-button-leading" data-m3-action="split-button-leading">
          <slot name="primary" :class="segmentClass" />
        </Primitive>
        <button v-else data-slot="split-button-leading" data-m3-action="split-button-leading">
          <span v-if="$slots.leading" data-slot="split-button-leading-icon" aria-hidden="true">
            <slot name="leading" />
          </span>
          <slot />
        </button>
      </Button>

      <component
        :is="menuEnabled ? MenuTrigger : Primitive"
        as-child
        :disabled="disabled"
        v-bind="menuAttributes"
      >
        <Button :variant="variant" :size="size" :tone="tone" :disabled="disabled" as-child>
          <Primitive v-if="$slots.trailing" as-child data-slot="split-button-trailing" data-m3-action="split-button-trailing">
            <slot name="trailing" :class="segmentClass" />
          </Primitive>
          <button v-else data-slot="split-button-trailing" data-m3-action="split-button-trailing">
            <span data-slot="split-button-trailing-icon" aria-hidden="true">
              <slot name="trailing-icon">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 14.975q-.2 0-.375-.062T11.3 14.7l-4.6-4.6q-.275-.275-.275-.7t.275-.7q.275-.275.475-.275t.7.275l3.9 3.9l3.9-3.9q.275-.275.7-.275t.7.275q.275.275.275.7t-.275.7l-4.6 4.6q-.15.15-.325.213t-.375.062" />
                </svg>
              </slot>
            </span>
          </button>
        </Button>
      </component>

      <MenuContent
        v-if="menuEnabled"
        data-slot="split-button-menu"
        :layout="menuLayout"
        :vibrant="menuVibrant"
        :align="align"
        :side-offset="sideOffset"
      >
        <slot name="menu" />
      </MenuContent>
    </div>
  </Menu>
</template>
