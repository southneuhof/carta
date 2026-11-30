<script lang="ts">
export interface PopoverProps {
  open?: boolean
  defaultOpen?: boolean
  modal?: boolean
}
</script>

<script setup lang="ts">
import { createPopoverController } from '@ui-sdk/core/popover'
import type { PopoverOpenChangeReason } from '@ui-sdk/core/popover'
import type { ChangeDetails } from '@ui-sdk/core'
import { Popover as Root } from '@ui-sdk/vue/popover'
import { computed, provide, shallowRef } from 'vue'
import { preserveOutsidePress } from '../../lib/floating'
import type { FloatingInteractionProps } from '../../lib/floating'
import { popoverContext } from './context'

const props = withDefaults(defineProps<PopoverProps>(), { open: undefined })
const emit = defineEmits<{ 'update:open': [open: boolean] }>()
const controller = createPopoverController()
const interaction = shallowRef<FloatingInteractionProps | null>(null)
const interactiveOutside = computed(() => Boolean(interaction.value?.preserveOutsideInteraction))
provide(popoverContext, { trigger: shallowRef(null), anchor: shallowRef(null), interaction })

function onOpenChange(open: boolean, details: ChangeDetails<PopoverOpenChangeReason>) {
  if (open) return
  const preserve = interaction.value?.preserveOutsideInteraction
  if (details.reason === 'focus-out') {
    preserveOutsidePress({ ...details, reason: 'outside-press' }, preserve)
  } else {
    preserveOutsidePress(details, preserve)
  }
}

function close() {
  controller.close()
}
</script>

<template>
  <Root
    :open="open"
    :default-open="defaultOpen"
    :modal="interactiveOutside ? false : props.modal"
    :controller="controller"
    @open-change="onOpenChange"
    @update:open="emit('update:open', $event)"
  >
    <slot :close="close" />
  </Root>
</template>
