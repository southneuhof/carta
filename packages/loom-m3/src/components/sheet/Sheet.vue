<script lang="ts">
export type { DialogRootProps as SheetProps } from 'reka-ui'
</script>

<script setup lang="ts">
import { DialogRoot } from 'reka-ui'

defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{ defaultOpen?: boolean; modal?: boolean }>(), { modal: true })
const open = defineModel<boolean | undefined>('open', { default: undefined })
</script>

<template>
  <DialogRoot v-slot="slotProps" v-model:open="open" :default-open="defaultOpen" :modal="modal">
    <slot v-bind="slotProps" />
  </DialogRoot>
</template>
