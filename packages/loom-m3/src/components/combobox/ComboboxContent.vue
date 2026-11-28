<script lang="ts">
import type { ComboboxContentProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'
import type { MenuLayout } from '../../lib/menu-classes'

export interface ComboboxContentProps extends RootProps {
  layout?: MenuLayout
  vibrant?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { ComboboxContent, ComboboxPortal, ComboboxViewport, useForwardPropsEmits } from 'reka-ui'
import type { ComboboxContentEmits } from 'reka-ui'
import { mergeProps } from 'vue'
import { cn } from '../../lib/cn'
import { menuContent, menuSurfaceName, menuViewport, setMenuItemMotionPositions } from '../../lib/menu-classes'

defineOptions({ inheritAttrs: false })

const { class: className, position = 'popper', layout = 'standard', vibrant = false, ...props } = defineProps<ComboboxContentProps>()
const emit = defineEmits<ComboboxContentEmits>()
const forwarded = useForwardPropsEmits(props, emit)
</script>

<template>
  <ComboboxPortal>
    <ComboboxContent
      v-bind="mergeProps(forwarded, $attrs, { onAnimationstart: setMenuItemMotionPositions })"
      :position="position"
      data-slot="combobox-content"
      :data-surface="menuSurfaceName(layout, vibrant)"
      :class="cn(menuContent(layout, vibrant), 'min-w-[clamp(11rem,var(--reka-combobox-trigger-width,0px),17.5rem)]', className)"
    >
      <ComboboxViewport data-slot="combobox-viewport" :class="menuViewport">
        <slot />
      </ComboboxViewport>
    </ComboboxContent>
  </ComboboxPortal>
</template>
