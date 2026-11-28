<script lang="ts">
import type { ContextMenuCheckboxItemProps as RootProps, ContextMenuCheckboxItemEmits } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ContextMenuCheckboxItemProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ContextMenuCheckboxItem as Root, useForwardPropsEmits, ContextMenuItemIndicator as Indicator } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuIcon, menuItem } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ContextMenuCheckboxItemProps>()
const emit = defineEmits<ContextMenuCheckboxItemEmits>()
const forwarded = useForwardPropsEmits(props, emit)
</script>

<template>
  <Root v-slot="slotProps" v-bind="forwarded" data-slot="context-menu-checkbox-item" :class="cn(menuItem, className)">
    <span v-if="$slots.leading" data-slot="context-menu-checkbox-item-leading" aria-hidden="true" :class="menuIcon">
      <slot name="leading" />
    </span>
    <slot v-bind="slotProps" />
    <span v-if="$slots.trailing" data-slot="context-menu-checkbox-item-trailing" class="ms-auto" :class="menuIcon">
      <slot name="trailing" />
    </span>
    <Indicator data-slot="context-menu-checkbox-item-indicator" class="ms-auto size-5 items-center justify-center" :class="menuIcon" v-bind="{ 'aria-hidden': 'true' }">
      <slot name="indicator">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <path transform="translate(0 24) scale(.025)" d="m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z" />
        </svg>
      </slot>
    </Indicator>
  </Root>
</template>
