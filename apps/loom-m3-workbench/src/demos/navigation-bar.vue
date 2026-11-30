<script setup lang="ts">
import { NavigationBar, NavigationBarItem } from '@southneuhof/loom-m3-vue/components/navigation-bar/index'

const destination = defineModel<string>({ default: 'Overview' })
const destinations = [
  { name: 'Overview', icon: 'M4 4h7v7H4zm9 0h7v7h-7zm-9 9h7v7H4zm9 0h7v7h-7z' },
  { name: 'Files', icon: 'M4 5h6l2 2h8v12H4z' },
  { name: 'Members', icon: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6m0 2c-4 0-7 2-7 4v2h14v-2c0-2-3-4-7-4' },
]
</script>

<template>
  <NavigationBar item-layout="horizontal-medium" ariaLabel="Project destinations">
    <NavigationBarItem v-for="item in destinations" :key="item.name" :active="destination === item.name" @click="destination = item.name">
      <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="item.icon" /></svg></template>
      {{ item.name }}
    </NavigationBarItem>
  </NavigationBar>
</template>
