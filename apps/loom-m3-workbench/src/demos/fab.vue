<script setup lang="ts">
import type { FabColor } from '@southneuhof/loom-m3-core'
import { Fab } from '@southneuhof/loom-m3-vue/components/fab/index'
import { ref } from 'vue'

const star = 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'
const lastFabAction = ref('')
const solidColors = [
  { color: 'solid-primary', label: 'Create a project' },
  { color: 'solid-secondary', label: 'Pin a project' },
  { color: 'solid-tertiary', label: 'Star a project' },
] satisfies { color: FabColor; label: string }[]
</script>

<template>
  <div class="grid gap-6">
    <div class="flex flex-wrap items-center gap-4">
      <Fab size="sm" ariaLabel="Add favorite" @click="lastFabAction = 'Favorite added'">
        <template #icon><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="star" /></svg></template>
      </Fab>
      <Fab color="secondary" ariaLabel="Pin favorite" @click="lastFabAction = 'Favorite pinned'">
        <template #icon><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="star" /></svg></template>
      </Fab>
      <Fab size="lg" color="tertiary" ariaLabel="Save favorite" @click="lastFabAction = 'Favorite saved'">
        <template #icon><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="star" /></svg></template>
      </Fab>
      <Fab size="md" color="surface" extended lowered @click="lastFabAction = 'Project created'">New project</Fab>
    </div>
    <div class="flex flex-wrap items-center gap-4">
      <Fab v-for="{ color, label } in solidColors" :key="color" :color="color" :aria-label="label" @click="lastFabAction = label">
        <template #icon><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="star" /></svg></template>
      </Fab>
    </div>
    <output v-if="lastFabAction" class="m3-body-medium">{{ lastFabAction }}</output>
  </div>
</template>
