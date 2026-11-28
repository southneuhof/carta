<script lang="ts">
import type { ContextMenuSubContentProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'
import type { MenuLayout } from '../../lib/menu-classes'

export interface ContextMenuSubContentProps extends RootProps {
  layout?: MenuLayout
  vibrant?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ContextMenuSubContent as Root, useForwardProps, ContextMenuPortal as Portal } from 'reka-ui'
import { mergeProps } from 'vue'
import { cn } from '../../lib/cn'
import { menuContent, menuSurfaceName, setMenuItemMotionPositions } from '../../lib/menu-classes'

defineOptions({ inheritAttrs: false })

const { class: className, layout = 'standard', vibrant = false, ...props } = defineProps<ContextMenuSubContentProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <Portal>
    <Root
      v-bind="mergeProps(forwarded, $attrs, { onAnimationstart: setMenuItemMotionPositions })"
      data-slot="context-menu-sub-content"
      :data-surface="menuSurfaceName(layout, vibrant)"
      :class="cn(menuContent(layout, vibrant), className)"
    >
      <slot />
    </Root>
  </Portal>
</template>
