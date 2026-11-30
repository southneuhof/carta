<script lang="ts">
import type { DialogVariant } from '@southneuhof/loom-m3-core'
import type { ModalInteractionProps, ModalPartProps } from '../../lib/modal'

export interface DialogContentProps extends ModalInteractionProps, ModalPartProps {
  variant?: DialogVariant
  teleport?: boolean | string | HTMLElement
  showClose?: boolean
}
</script>

<script setup lang="ts">
import CloseIcon from '../../lib/CloseIcon.vue'
import ModalSurface from '../../lib/ModalSurface.vue'
import DialogClose from './DialogClose.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DialogContentProps>(), {
  variant: 'basic',
  teleport: true,
  closeOnOutsideClick: true,
  closeOnEscape: true,
  autoFocusOnOpen: true,
  restoreFocusOnClose: true,
})
</script>

<template>
  <ModalSurface
    v-bind="$attrs"
    kind="dialog"
    :teleport="teleport"
    :motion="variant === 'basic'"
    :full-screen="variant === 'fullscreen'"
    :close-on-outside-click="closeOnOutsideClick"
    :close-on-escape="closeOnEscape"
    :preserve-outside-interaction="preserveOutsideInteraction"
    :auto-focus-on-open="autoFocusOnOpen"
    :restore-focus-on-close="restoreFocusOnClose"
    :as="as"
    :as-child="asChild"
    :class="props.class"
    :data-variant="variant"
    :data-show-close="showClose || undefined"
  >
    <div v-if="$slots.icon" data-slot="dialog-icon"><slot name="icon" /></div>
    <slot />
    <DialogClose v-if="showClose" ariaLabel="Close" data-dialog-dismiss>
      <slot name="close-icon"><CloseIcon /></slot>
    </DialogClose>
  </ModalSurface>
</template>
