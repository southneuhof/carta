<script lang="ts">
import type { MenuLayout } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { FloatingInteractionProps, FloatingPositionProps } from '../../lib/floating'

export interface MenuContentProps extends FloatingPositionProps, FloatingInteractionProps {
  as?: string | Component
  asChild?: boolean
  layout?: MenuLayout
  vibrant?: boolean
  loop?: boolean
  matchWidth?: boolean
}
</script>

<script setup lang="ts">
import { cn, setMenuItemMotionPositions } from '@southneuhof/loom-m3-core'
import { MenuContent as Root } from '@ui-sdk/vue/menu'
import { computed, inject, mergeProps, onScopeDispose } from 'vue'
import { floatingHostAttrs, menuSurfaceName, useTriggerWidth } from '../../lib/floating'
import FloatingSurface from '../../lib/FloatingSurface.vue'
import Primitive from '../../lib/Primitive.vue'
import { menuContext } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<MenuContentProps>(), {
  as: 'div', layout: 'standard', autoFocusOnOpen: true, restoreFocusOnClose: true, side: 'bottom', align: 'start', sideOffset: 0,
})
const childHost = computed(() => props.asChild || props.as === 'template')
const matchWidthStyle = computed(() => props.matchWidth ? {
  minWidth: 'min(176px, var(--m3-trigger-width))',
  maxWidth: 'max(280px, var(--m3-trigger-width))',
} : undefined)
const context = inject(menuContext)
if (context) context.interaction.value = props
onScopeDispose(() => {
  if (context?.interaction.value === props) context.interaction.value = null
})
const setContent = useTriggerWidth(() => context?.trigger.value ?? null)
</script>

<template>
  <Root
    :side="side"
    :align="align"
    :side-offset="sideOffset"
    :align-offset="alignOffset"
    :collision-padding="collisionPadding"
    :arrow-padding="arrowPadding"
    :anchor="anchor"
    :keep-mounted="forceMount"
    :final-focus="restoreFocusOnClose ? undefined : 'none'"
  >
    <template #render="{ props: bindings, state }">
      <Primitive
        :ref="setContent"
        v-bind="mergeProps(bindings, { dir: context?.direction() }, childHost ? $attrs : floatingHostAttrs($attrs), { onTransitionstart: setMenuItemMotionPositions })"
        :as="as"
        :as-child="asChild"
        :data-slot="$attrs['data-slot'] ?? 'menu-content'"
        :data-menu-shadow="childHost ? undefined : ''"
        :data-surface="menuSurfaceName(layout, vibrant)"
        :data-state="state.open ? 'open' : 'closed'"
        :class="cn('m3-menu-motion', childHost && props.class)"
        :data-match-width="matchWidth || undefined"
        :style="childHost ? matchWidthStyle : undefined"
      >
        <slot v-if="childHost" />
        <FloatingSurface
          v-else
          v-bind="{ style: $attrs.style }"
          :class="props.class"
          :style="matchWidthStyle"
        >
          <slot />
        </FloatingSurface>
      </Primitive>
    </template>
  </Root>
</template>
