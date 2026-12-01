<script lang="ts">
import type { ClassValue, SheetSide } from '@southneuhof/loom-m3-core'
import type { ModalInteractionProps } from '../../lib/modal'

export interface SheetContentProps extends ModalInteractionProps {
  side?: SheetSide
  showDragHandle?: boolean
  showClose?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { resolveSheetDefaults } from '@southneuhof/loom-m3-core/contracts'
import { computed } from 'vue'
import CloseIcon from '../../lib/CloseIcon.vue'
import ModalSurface from '../../lib/ModalSurface.vue'
import SheetClose from './SheetClose.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SheetContentProps>(), {
  side: 'right',
  closeOnOutsideClick: true,
  closeOnEscape: true,
  showDragHandle: undefined,
  showClose: undefined,
  autoFocusOnOpen: true,
  restoreFocusOnClose: true,
})
const sheet = computed(() => resolveSheetDefaults(props.side, props.showDragHandle, props.showClose))
</script>

<template>
  <ModalSurface
    v-bind="$attrs"
    kind="sheet"
    motion
    :close-on-outside-click="closeOnOutsideClick"
    :close-on-escape="closeOnEscape"
    :preserve-outside-interaction="preserveOutsideInteraction"
    :auto-focus-on-open="autoFocusOnOpen"
    :restore-focus-on-close="restoreFocusOnClose"
    :class="props.class"
    :data-side="side"
  >
    <div v-if="sheet.showDragHandle" data-slot="sheet-handle" aria-hidden="true" />
    <slot />
    <SheetClose v-if="sheet.showCloseButton" ariaLabel="Close">
      <slot name="close-icon"><CloseIcon /></slot>
    </SheetClose>
  </ModalSurface>
</template>
