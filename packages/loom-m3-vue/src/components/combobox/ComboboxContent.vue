<script lang="ts">
import type { MenuLayout } from '@southneuhof/loom-m3-core'
import type { FloatingPositionProps } from '../../lib/floating'

export interface ComboboxContentProps extends FloatingPositionProps {
  layout?: MenuLayout
  vibrant?: boolean
  matchWidth?: boolean
}
</script>

<script setup lang="ts">
import { SELECT_SIDE_OFFSET, resolveMenuSurface } from '@southneuhof/loom-m3-core/contracts'
import { animateMenuItems } from '@southneuhof/loom-m3-core'
import { ComboboxContent as SdkContent } from '@ui-sdk/vue/combobox'
import { inject, mergeProps } from 'vue'
import { asHTMLElement, floatingHostAttrs, useTriggerWidth } from '../../lib/floating'
import FloatingSurface from '../../lib/FloatingSurface.vue'
import { comboboxKey } from './context'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<ComboboxContentProps>(), { layout: 'standard' })
const root = inject(comboboxKey)
const setContent = useTriggerWidth(() => asHTMLElement(props.anchor) ?? root?.anchor.value ?? root?.input.value ?? null)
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
    :anchor="typeof anchor === 'string' ? anchor : asHTMLElement(anchor) ?? root?.anchor.value"
    :keep-mounted="forceMount"
    class="m3-menu-motion"
    data-slot="combobox-content"
    :data-surface="resolveMenuSurface(layout, vibrant)"
  >
    <template #render="{ props: bindings }">
      <div v-bind="bindings" :ref="setContent" data-slot="combobox-content" data-menu-shadow :data-match-width="matchWidth ? 'exact' : undefined">
        <FloatingSurface
          v-bind="{ style: $attrs.style }"
          data-slot="combobox-viewport"
          :class="props.class"
        >
          <slot />
        </FloatingSurface>
      </div>
    </template>
  </SdkContent>
</template>
