<script lang="ts">
import type { ContextMenuSubTriggerProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface ContextMenuSubTriggerProps extends RootProps {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ContextMenuSubTrigger as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'
import { menuIcon, menuItem } from '../../lib/menu-classes'

const { class: className, ...props } = defineProps<ContextMenuSubTriggerProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Root v-bind="forwarded" data-slot="context-menu-sub-trigger" :class="cn(menuItem, className)">
    <span v-if="$slots.leading" data-slot="context-menu-sub-trigger-leading" aria-hidden="true" :class="menuIcon">
      <slot name="leading" />
    </span>
    <slot />
    <span v-if="$slots.trailing" data-slot="context-menu-sub-trigger-trailing" class="ms-auto" :class="menuIcon">
      <slot name="trailing" />
    </span>
    <span data-slot="context-menu-sub-trigger-icon" aria-hidden="true" class="ms-auto size-5 rtl:rotate-180" :class="menuIcon">
      <slot name="trailing-icon">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <path transform="translate(0 24) scale(.025)" d="M504-480 348-636q-11-11-11-28t11-28q11-11 28-11t28 11l184 184q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13L404-268q-11 11-28 11t-28-11q-11-11-11-28t11-28l156-156Z" />
        </svg>
      </slot>
    </span>
  </Root>
</template>
