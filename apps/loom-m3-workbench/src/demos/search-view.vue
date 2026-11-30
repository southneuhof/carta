<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3-vue/components/button'
import { SearchView } from '@southneuhof/loom-m3-vue/components/search-view'
import { computed, ref } from 'vue'

const trails = ['Lakeside trail', 'Pine forest walk', 'North ridge loop', 'Meadow path']
const dockedQuery = ref('')
const fullScreenQuery = ref('')
const dockedResults = computed(() => findTrails(dockedQuery.value))
const fullScreenResults = computed(() => findTrails(fullScreenQuery.value))

function findTrails(query: string) {
  return trails.filter(trail => trail.toLowerCase().includes(query.toLowerCase().trim()))
}
</script>

<template>
  <div class="grid justify-items-start gap-3 sm:grid-cols-[minmax(0,18rem)_auto] sm:items-center">
    <SearchView v-model="dockedQuery" trigger-label="Docked search" ariaLabel="Find trails" placeholder="Find a trail">
      <ul v-if="dockedResults.length" class="search-trails" aria-label="Trails">
        <li v-for="trail in dockedResults" :key="trail">{{ trail }}</li>
      </ul>
      <p v-else class="search-trails">No trails found.</p>
    </SearchView>

    <SearchView v-model="fullScreenQuery" variant="full-screen" ariaLabel="Find trails" placeholder="Find a trail">
      <template #trigger>
        <Button variant="tonal">Full-screen search</Button>
      </template>
      <ul v-if="fullScreenResults.length" class="search-trails" aria-label="Trails">
        <li v-for="trail in fullScreenResults" :key="trail">{{ trail }}</li>
      </ul>
      <p v-else class="search-trails">No trails found.</p>
    </SearchView>
  </div>
</template>

<style scoped>
.search-trails {
  padding: 12px 16px;
  font-size: var(--md-sys-typescale-body-large-size);
}

.search-trails li {
  padding-block: 12px;
  border-block-end: 1px solid var(--md-sys-color-outline-variant);
}
</style>
