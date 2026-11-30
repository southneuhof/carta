<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3-vue/components/button/index'
import { NavigationRail, NavigationRailItem } from '@southneuhof/loom-m3-vue/components/navigation-rail/index'
import { ref } from 'vue'

const destination = defineModel<string>({ default: 'Overview' })
const railExpanded = ref(false)
const destinations = [
  { name: 'Overview', icon: 'M4 4h7v7H4zm9 0h7v7h-7zm-9 9h7v7H4zm9 0h7v7h-7z' },
  { name: 'Files', icon: 'M4 5h6l2 2h8v12H4z' },
  { name: 'Members', icon: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6m0 2c-4 0-7 2-7 4v2h14v-2c0-2-3-4-7-4' },
]
</script>

<template>
  <div class="flex flex-wrap items-start gap-4">
    <NavigationRail v-model:expanded="railExpanded" ariaLabel="Project rail" class="rounded-s-m3-md bg-surface-container-low">
      <template #header>
        <Button variant="text" v-bind="{ 'aria-expanded': railExpanded }" @click="railExpanded = !railExpanded">
          {{ railExpanded ? 'Collapse' : 'Expand' }}
        </Button>
      </template>
      <NavigationRailItem v-for="item in destinations" :key="item.name" :active="destination === item.name" @click="destination = item.name">
        <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="item.icon" /></svg></template>
        {{ item.name }}
      </NavigationRailItem>
    </NavigationRail>
    <NavigationRail modal ariaLabel="Project navigation">
      <template #trigger>
        <Button variant="tonal">Open navigation</Button>
      </template>
      <template #header="{ close }">
        <Button variant="text" @click="close">Close navigation</Button>
      </template>
      <NavigationRailItem v-for="item in destinations" :key="item.name" :active="destination === item.name" @click="destination = item.name">
        <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="item.icon" /></svg></template>
        {{ item.name }}
      </NavigationRailItem>
    </NavigationRail>
  </div>
</template>
