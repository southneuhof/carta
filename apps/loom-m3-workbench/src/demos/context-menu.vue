<script setup lang="ts">
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@southneuhof/loom-m3-vue/components/context-menu/index'

defineProps<{ hideOutput?: boolean }>()

const menuAction = defineModel<string>({ default: '' })
</script>

<template>
  <ContextMenu>
    <ContextMenuTrigger v-bind="{ tabindex: 0 }" class="rounded-m3-md border border-dashed border-outline p-6 m3-body-medium text-on-surface-variant m3-focus-ring">
      Right-click for file actions
    </ContextMenuTrigger>
    <ContextMenuContent>
      <ContextMenuItem @select="menuAction = 'Duplicate'">Duplicate</ContextMenuItem>
      <ContextMenuItem @select="menuAction = 'Move to folder'">Move to folder</ContextMenuItem>
    </ContextMenuContent>
  </ContextMenu>
  <output v-if="menuAction && !hideOutput" class="m3-body-medium text-on-surface-variant">Selected {{ menuAction }}</output>
</template>
