<script setup lang="ts">
import { FabMenu, FabMenuItem } from '@southneuhof/loom-m3-vue/components/fab-menu/index'
import { ref } from 'vue'

const lastFabMenuAction = ref('')
</script>

<template>
  <div class="flex min-h-58 items-end justify-between gap-4">
    <output v-if="lastFabMenuAction" class="m3-body-medium">{{ lastFabMenuAction }}</output>
    <FabMenu class="ms-auto" ariaLabel="Create" close-aria-label="Close create actions">
      <FabMenuItem @select="lastFabMenuAction = 'Folder created'">New folder</FabMenuItem>
      <FabMenuItem @select="lastFabMenuAction = 'Document created'">New document</FabMenuItem>
    </FabMenu>
  </div>
</template>
