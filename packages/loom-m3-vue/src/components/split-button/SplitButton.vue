<script lang="ts">
import type { ActionSize, ActionTone, Alignment, ClassValue, MenuLayout, SplitButtonVariant } from '@southneuhof/loom-m3-core'

export interface SplitButtonProps {
  variant?: SplitButtonVariant
  size?: ActionSize
  tone?: ActionTone
  disabled?: boolean
  href?: string
  type?: 'button' | 'submit' | 'reset'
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
import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
import { splitChevron } from '@southneuhof/loom-m3-core/icons'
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
const primary = computed(() => resolveActionAttributes(props))
const menuAttributes = computed(() => ({ 'aria-label': props.menuAriaLabel }))
const segmentClass = 'm3-state-layer m3-focus-ring m3-touch-target'
</script>

<template>
  <Menu v-model:open="open">
    <div
      data-slot="split-button"
      :data-variant="variant"
      :data-tone="primary.attributes['data-tone']"
      :data-size="size"
      :data-disabled="primary.attributes['data-disabled']"
      :class="cn(props.class)"
    >
      <Button
        :variant="variant"
        :size="size"
        :tone="tone"
        :disabled="disabled"
        :type="type"
        as-child
        @click="emit('click', $event)"
      >
        <Primitive v-if="$slots.primary" as-child data-slot="split-button-leading" data-m3-action="split-button-leading">
          <slot name="primary" :class="segmentClass" />
        </Primitive>
        <component v-else :is="primary.tag" v-bind="primary.attributes" data-slot="split-button-leading" data-m3-action="split-button-leading">
          <span v-if="$slots.leading" data-slot="split-button-leading-icon" aria-hidden="true">
            <slot name="leading" />
          </span>
          <slot />
        </component>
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
                <svg v-bind="splitChevron.svg" aria-hidden="true">
                  <path v-bind="splitChevron.path" />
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
