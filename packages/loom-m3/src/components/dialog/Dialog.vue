<script lang="ts">
export type { DialogRootProps as DialogProps } from 'reka-ui'
</script>

<script setup lang="ts">
import { DialogRoot, type DialogRootEmits, type DialogRootProps } from 'reka-ui'

defineOptions({ inheritAttrs: false })

withDefaults(defineProps<DialogRootProps>(), { open: undefined, modal: true })
const emit = defineEmits<DialogRootEmits>()
</script>

<template>
  <DialogRoot v-slot="slotProps" :open="open" :default-open="defaultOpen" :modal="modal" @update:open="emit('update:open', $event)">
    <slot v-bind="slotProps" />
  </DialogRoot>
</template>
