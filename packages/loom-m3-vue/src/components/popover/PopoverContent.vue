<script lang="ts">
import type { FloatingInteractionProps, FloatingPositionProps } from '../../lib/floating'

export interface PopoverContentProps extends FloatingPositionProps, FloatingInteractionProps {
  matchWidth?: boolean
  vibrant?: boolean
  teleport?: boolean | string | HTMLElement
}
</script>

<script setup lang="ts">
import { POPOVER_SIDE_OFFSET } from '@southneuhof/loom-m3-core/contracts'
import { animateMenuItems } from '@southneuhof/loom-m3-core'
import { PopoverContent as Content } from '@ui-sdk/vue/popover'
import { inject, mergeProps, onScopeDispose, useTemplateRef } from 'vue'
import { asHTMLElement, floatingHostAttrs, useTriggerWidth } from '../../lib/floating'
import FloatingSurface from '../../lib/FloatingSurface.vue'
import Primitive from '../../lib/Primitive.vue'
import { popoverContext } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<PopoverContentProps>(), {
  align: 'center',
  side: 'bottom',
  sideOffset: POPOVER_SIDE_OFFSET,
  teleport: true,
  autoFocusOnOpen: true,
  restoreFocusOnClose: true,
})
const context = inject(popoverContext)
if (context) context.interaction.value = props
onScopeDispose(() => {
  if (context?.interaction.value === props) context.interaction.value = null
})
const setContent = useTriggerWidth(() => asHTMLElement(props.anchor ?? context?.anchor.value) ?? context?.trigger.value ?? null)
const localContainer = useTemplateRef<HTMLSpanElement>('localContainer')

function container() {
  if (props.teleport === false) return localContainer.value
  if (typeof props.teleport === 'string' && typeof document !== 'undefined') return document.querySelector(props.teleport)
  if (typeof props.teleport === 'object') return props.teleport
  return undefined
}
</script>

<template>
  <span v-if="teleport === false" ref="localContainer" style="display: contents" />
  <Content
    v-if="teleport !== false || localContainer"
    :align="align"
    :side="side"
    :side-offset="sideOffset"
    :align-offset="alignOffset"
    :collision-padding="collisionPadding"
    :arrow-padding="arrowPadding"
    :anchor="anchor ?? context?.anchor.value"
    :initial-focus="autoFocusOnOpen ? 'auto' : 'none'"
    :final-focus="restoreFocusOnClose ? undefined : 'none'"
    :keep-mounted="forceMount"
    :container="container()"
  >
    <template #render="{ props: bindings }">
      <Primitive
        :ref="setContent"
        v-bind="mergeProps(bindings, floatingHostAttrs($attrs), {
          ...($attrs['aria-label'] != null && $attrs['aria-labelledby'] == null
            ? { 'aria-labelledby': undefined }
            : {}),
          onTransitionrun: animateMenuItems,
        })"
        :data-slot="$attrs['data-slot'] ?? 'popover-content'"
        data-menu-shadow
        :data-surface="vibrant ? 'vibrant' : 'standard'"
        :data-match-width="matchWidth || undefined"
        class="m3-menu-motion"
      >
        <FloatingSurface v-bind="{ style: $attrs.style }" :class="props.class">
          <slot />
        </FloatingSurface>
      </Primitive>
    </template>
  </Content>
</template>
