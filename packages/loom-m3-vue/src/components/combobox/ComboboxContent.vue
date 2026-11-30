<script lang="ts">
import type { MenuLayout } from '@southneuhof/loom-m3-core'
import type { FloatingPositionProps } from '../../lib/floating'

export interface ComboboxContentProps extends FloatingPositionProps {
  layout?: MenuLayout
  vibrant?: boolean
  matchWidth?: boolean
  position?: 'popper' | 'inline'
}
</script>

<script setup lang="ts">
import { setMenuItemMotionPositions } from '@southneuhof/loom-m3-core'
import { ComboboxContent as SdkContent } from '@ui-sdk/vue/combobox'
import { inject, mergeProps } from 'vue'
import { asHTMLElement, floatingHostAttrs, menuSurfaceName, useTriggerWidth } from '../../lib/floating'
import FloatingSurface from '../../lib/FloatingSurface.vue'
import { comboboxKey } from './context'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<ComboboxContentProps>(), { layout: 'standard', position: 'popper' })
const root = inject(comboboxKey)
const setContent = useTriggerWidth(() => asHTMLElement(props.anchor) ?? root?.anchor.value ?? root?.input.value ?? null)
</script>

<template>
  <SdkContent
    v-bind="mergeProps(floatingHostAttrs($attrs), { onTransitionstart: setMenuItemMotionPositions })"
    :side="side"
    :align="align"
    :side-offset="sideOffset"
    :align-offset="alignOffset"
    :collision-padding="collisionPadding"
    :arrow-padding="arrowPadding"
    :anchor="typeof anchor === 'string' ? anchor : asHTMLElement(anchor) ?? root?.anchor.value"
    :keep-mounted="forceMount"
    class="m3-menu-motion"
    data-slot="combobox-content"
    :data-surface="menuSurfaceName(layout, vibrant)"
    :data-match-width="matchWidth || undefined"
  >
    <template #render="{ props: bindings }">
      <div v-bind="bindings" :ref="setContent" data-slot="combobox-content" data-menu-shadow>
        <FloatingSurface
          v-bind="{ style: $attrs.style }"
          data-slot="combobox-viewport"
          :class="props.class"
          :style="matchWidth ? { width: 'var(--m3-trigger-width)', minWidth: 0, maxWidth: 'none' } : undefined"
        >
          <slot />
        </FloatingSurface>
      </div>
    </template>
  </SdkContent>
</template>
