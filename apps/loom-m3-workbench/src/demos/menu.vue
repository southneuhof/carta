<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3-vue/components/button/index'
import {
  Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuItem, MenuLabel, MenuSeparator,
  MenuSub, MenuSubContent, MenuSubTrigger, MenuTrigger,
} from '@southneuhof/loom-m3-vue/components/menu/index'
import { ref } from 'vue'

defineProps<{ hideOutput?: boolean }>()

const menuAction = defineModel<string>({ default: '' })
const showGrid = ref(true)
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <Menu>
      <MenuTrigger as-child><Button variant="tonal">Standard menu</Button></MenuTrigger>
      <MenuContent align="start" :side-offset="4">
        <MenuLabel>File</MenuLabel>
        <MenuItem @select="menuAction = 'Rename'">Rename</MenuItem>
        <MenuSub>
          <MenuSubTrigger>Export as</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem @select="menuAction = 'Export as PDF'">PDF</MenuItem>
            <MenuItem @select="menuAction = 'Export as CSV'">CSV</MenuItem>
          </MenuSubContent>
        </MenuSub>
        <MenuSeparator />
        <MenuCheckboxItem v-model="showGrid">Show grid</MenuCheckboxItem>
      </MenuContent>
    </Menu>

    <Menu>
      <MenuTrigger as-child><Button variant="outlined">Grouped menu</Button></MenuTrigger>
      <MenuContent layout="grouped" align="start" :side-offset="4">
        <MenuGroup>
          <MenuItem @select="menuAction = 'Rename'">Rename</MenuItem>
          <MenuItem @select="menuAction = 'Duplicate'">Duplicate</MenuItem>
        </MenuGroup>
        <MenuGroup>
          <MenuItem @select="menuAction = 'Move to folder'">Move to folder</MenuItem>
          <MenuItem @select="menuAction = 'Archive'">Archive</MenuItem>
        </MenuGroup>
      </MenuContent>
    </Menu>

    <Menu>
      <MenuTrigger as-child><Button variant="outlined">Vibrant menu</Button></MenuTrigger>
      <MenuContent vibrant align="start" :side-offset="4">
        <MenuItem @select="menuAction = 'Share'">Share</MenuItem>
        <MenuItem @select="menuAction = 'Copy link'">Copy link</MenuItem>
      </MenuContent>
    </Menu>
  </div>
  <output v-if="menuAction && !hideOutput" class="m3-body-medium text-on-surface-variant">Selected {{ menuAction }}</output>
</template>
