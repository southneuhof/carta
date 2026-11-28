<script lang="ts">
import type { SelectContentProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'
import type { MenuLayout } from '../../lib/menu-classes'

export interface SelectContentProps extends RootProps {
  layout?: MenuLayout
  vibrant?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { SelectContent, SelectPortal, SelectViewport, useForwardPropsEmits } from 'reka-ui'
import type { SelectContentEmits } from 'reka-ui'
import { mergeProps } from 'vue'
import { cn } from '../../lib/cn'
import { menuContent, menuSurfaceName, menuViewport, setMenuItemMotionPositions } from '../../lib/menu-classes'

defineOptions({ inheritAttrs: false })

const { class: className, position = 'popper', layout = 'standard', vibrant = false, ...props } = defineProps<SelectContentProps>()
const emit = defineEmits<SelectContentEmits>()
const forwarded = useForwardPropsEmits(props, emit)
</script>

<template>
  <SelectPortal>
    <SelectContent
      v-bind="mergeProps(forwarded, $attrs, { onAnimationstart: setMenuItemMotionPositions })"
      :position="position"
      data-slot="select-content"
      :data-surface="menuSurfaceName(layout, vibrant)"
      :class="cn(menuContent(layout, vibrant), 'min-w-[clamp(11rem,var(--reka-select-trigger-width,0px),17.5rem)]', className)"
    >
      <SelectViewport data-slot="select-viewport" :class="menuViewport">
        <slot />
      </SelectViewport>
    </SelectContent>
  </SelectPortal>
</template>
