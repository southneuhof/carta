<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { DialogBackdrop, DialogContent } from '@ui-sdk/vue/dialog'
import Primitive from './Primitive.vue'
import { useModalSurface } from './modal'
import type { ModalInteractionProps, ModalPartProps } from './modal'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ModalInteractionProps & ModalPartProps & {
  kind: 'dialog' | 'sheet'
  teleport?: boolean | string | HTMLElement
  motion?: boolean
  fullScreen?: boolean
}>(), { teleport: true, as: 'div', autoFocusOnOpen: true, restoreFocusOnClose: true })

const modal = useModalSurface(() => props)
</script>

<template>
  <Teleport :disabled="teleport === false" :to="typeof teleport === 'boolean' ? 'body' : teleport">
    <DialogBackdrop
      v-if="modal"
    >
      <template #render="{ props: bindings }">
        <div
          v-bind="bindings"
          :data-slot="`${kind}-overlay`"
          :data-variant="fullScreen ? 'fullscreen' : undefined"
          :class="motion ? 'm3-scrim-motion' : undefined"
        />
      </template>
    </DialogBackdrop>
    <DialogContent
      v-bind="$attrs"
      inline
      :class="cn(motion && kind === 'dialog' && 'm3-dialog-motion', props.class)"
      :initial-focus="autoFocusOnOpen ? 'auto' : 'none'"
      :final-focus="restoreFocusOnClose ? 'trigger' : 'none'"
    >
      <template #render="{ props: bindings }">
        <Primitive v-bind="bindings" :as="as" :as-child="asChild" :data-slot="$attrs['data-slot'] ?? `${kind}-content`">
          <div v-if="kind === 'dialog' && motion && !asChild" data-slot="dialog-body">
            <slot />
          </div>
          <slot v-else />
        </Primitive>
      </template>
    </DialogContent>
  </Teleport>
</template>
