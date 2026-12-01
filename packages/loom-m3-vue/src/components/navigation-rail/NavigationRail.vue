<script lang="ts">
import type { ClassValue, NavigationRailAlignment } from '@southneuhof/loom-m3-core'

export interface NavigationRailProps {
  align?: NavigationRailAlignment
  modal?: boolean
  ariaLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { computed, provide } from 'vue'
import { Dialog, DialogTrigger } from '../dialog'
import ModalSurface from '../../lib/ModalSurface.vue'
import Primitive from '../../lib/Primitive.vue'
import { navigationRailContext } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<NavigationRailProps>(), {
  align: 'top',
  ariaLabel: 'Primary navigation',
})
const expanded = defineModel<boolean>('expanded', { default: false })
defineSlots<{
  default?: () => unknown
  trigger?: () => unknown
  header?: (scope: { close: () => void }) => unknown
  footer?: (scope: { close: () => void }) => unknown
}>()
const RailRoot = computed(() => props.modal ? Dialog : Primitive)
const RailSurface = computed(() => props.modal ? ModalSurface : Primitive)
provide(navigationRailContext, expanded)

function collapse() {
  expanded.value = false
}
</script>

<template>
  <RailRoot
    v-bind="modal ? { open: expanded, 'onUpdate:open': (value: boolean) => { expanded = value } } : { as: 'template' }"
  >
    <DialogTrigger v-if="modal && $slots.trigger" as-child>
      <slot name="trigger" />
    </DialogTrigger>
    <RailSurface
      v-bind="modal ? {
        kind: 'dialog',
        'data-variant': 'navigation-rail',
        'aria-label': ariaLabel,
        dir: $attrs.dir,
        closeOnEscape: true,
        closeOnOutsideClick: true,
      } : { as: 'template' }"
    >
      <nav
        v-bind="$attrs"
        data-slot="navigation-rail"
        :data-align="align"
        :data-expanded="expanded"
        :data-modal="modal || undefined"
        :aria-label="ariaLabel"
        :class="cn(props.class)"
      >
        <div v-if="$slots.header" data-slot="navigation-rail-header">
          <slot name="header" :close="collapse" />
        </div>
        <div data-slot="navigation-rail-items">
          <slot />
        </div>
        <div v-if="$slots.footer" data-slot="navigation-rail-footer">
          <slot name="footer" :close="collapse" />
        </div>
      </nav>
    </RailSurface>
  </RailRoot>
</template>
