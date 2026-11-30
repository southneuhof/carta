<script lang="ts">
import type { ModalRootProps } from '../../lib/modal'

export type DialogProps = ModalRootProps
</script>

<script setup lang="ts">
import { Dialog as SdkDialog } from '@ui-sdk/vue/dialog'
import { provideModal } from '../../lib/modal'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DialogProps>(), { open: undefined, modal: true })
const emit = defineEmits<{ 'update:open': [value: boolean] }>()
defineSlots<{ default?: (scope: { open: boolean; close: () => void }) => unknown }>()

const { open, setOpen, close, onOpenChange, persistentElements } = provideModal(props, value => emit('update:open', value))
</script>

<template>
  <SdkDialog
    :open="open"
    :modal="modal"
    :persistent-elements="persistentElements"
    close-on-outside-press
    presentation="dialog"
    @open-change="onOpenChange"
    @update:open="setOpen"
  >
    <slot :open="open" :close="close" />
  </SdkDialog>
</template>
