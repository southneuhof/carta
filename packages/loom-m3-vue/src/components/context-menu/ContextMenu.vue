<script lang="ts">
import type { MenuProps } from '../menu/Menu.vue'

export interface ContextMenuProps extends MenuProps {
  pressOpenDelay?: number
}
</script>

<script setup lang="ts">
import { provide } from 'vue'
import Menu from '../menu/Menu.vue'
import { contextMenuDelay } from './context'

const props = withDefaults(defineProps<ContextMenuProps>(), {
  open: undefined,
  modal: undefined,
  pressOpenDelay: 700,
})
provide(contextMenuDelay, () => props.pressOpenDelay)
const emit = defineEmits<{ 'update:open': [open: boolean] }>()
</script>

<template>
  <Menu
    :open="open"
    :default-open="defaultOpen"
    :dir="dir"
    :modal="modal"
    @update:open="emit('update:open', $event)"
  >
    <slot />
  </Menu>
</template>
