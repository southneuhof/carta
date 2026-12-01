<script lang="ts">
import type { MenuLayout } from '@southneuhof/loom-m3-core'
import type { FloatingPositionProps } from '../../lib/floating'

export interface SelectContentProps extends FloatingPositionProps {
  layout?: MenuLayout
  vibrant?: boolean
  matchWidth?: boolean
  position?: 'popper' | 'item-aligned'
}
</script>

<script setup lang="ts">
import { SELECT_SIDE_OFFSET, resolveMenuSurface } from '@southneuhof/loom-m3-core/contracts'
import { animateMenuItems } from '@southneuhof/loom-m3-core'
import { SelectContent as SdkContent } from '@ui-sdk/vue/select'
import { inject, mergeProps } from 'vue'
import { asHTMLElement, floatingHostAttrs, useTriggerWidth } from '../../lib/floating'
import FloatingSurface from '../../lib/FloatingSurface.vue'
import { selectTriggerKey } from './context'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<SelectContentProps>(), { layout: 'standard', position: 'popper' })
const trigger = inject(selectTriggerKey)
const setContent = useTriggerWidth(() => asHTMLElement(props.anchor) ?? trigger?.value ?? null)
</script>

<template>
  <SdkContent
    v-bind="mergeProps(floatingHostAttrs($attrs), { onTransitionrun: animateMenuItems })"
    :side="side"
    :align="align"
    :side-offset="sideOffset ?? SELECT_SIDE_OFFSET"
    :align-offset="alignOffset"
    :collision-padding="collisionPadding"
    :arrow-padding="arrowPadding"
    :anchor="typeof anchor === 'string' ? anchor : asHTMLElement(anchor)"
    :align-item-with-trigger="position === 'item-aligned'"
    :keep-mounted="forceMount"
    class="m3-menu-motion"
    data-slot="select-content"
    :data-surface="resolveMenuSurface(layout, vibrant)"
  >
    <template #render="{ props: bindings }">
      <div v-bind="bindings" :ref="setContent" data-slot="select-content" data-menu-shadow :data-match-width="matchWidth ? 'exact' : undefined">
        <FloatingSurface
          v-bind="{ style: $attrs.style }"
          data-slot="select-viewport"
          :class="props.class"
        >
          <slot />
        </FloatingSurface>
      </div>
    </template>
  </SdkContent>
</template>
