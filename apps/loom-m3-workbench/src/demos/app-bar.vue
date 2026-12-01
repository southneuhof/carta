<script setup lang="ts">
import { computed, ref } from 'vue'
import { AppBar, type AppBarVariant } from '@southneuhof/loom-m3-vue/components/app-bar'
import { IconButton } from '@southneuhof/loom-m3-vue/components/icon-button'
import { SearchView } from '@southneuhof/loom-m3-vue/components/search-view'

const bars: { label: string; variant: AppBarVariant; title: string; subtitle?: string }[] = [
  { label: 'Small', variant: 'small', title: 'Trail guide' },
  { label: 'Center aligned', variant: 'center-aligned', title: 'Trail guide' },
  { label: 'Medium flexible', variant: 'medium-flexible', title: 'Lakeside trail', subtitle: '6 km · Easy' },
  { label: 'Large flexible', variant: 'large-flexible', title: 'Ridge loop', subtitle: '12 km · Moderate' },
  { label: 'Search', variant: 'search', title: 'Trail guide' },
]

const stops = ['Pine footbridge', 'North shore', 'Meadow lookout']
const query = ref('')
const results = computed(() => stops.filter(stop => stop.toLowerCase().includes(query.value.trim().toLowerCase())))
</script>

<template>
  <div id="trail-guide" class="grid gap-5">
    <section v-for="{ label, variant, title, subtitle } in bars" :key="variant" class="grid min-w-0 gap-2">
      <h4 class="m3-label-large">{{ label }}</h4>
      <div
        class="app-bar-sample"
        :class="{ 'app-bar-sample-scroll': subtitle }"
        :tabindex="subtitle ? 0 : undefined"
        :aria-label="subtitle ? title : undefined"
        :role="subtitle ? 'region' : undefined"
      >
        <AppBar :variant="variant" :title="title" :subtitle="subtitle">
          <template v-if="variant !== 'search'" #navigation>
            <IconButton as="a" href="#trail-guide" ariaLabel="Trail guide examples">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="m12 5-7 7 7 7M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </IconButton>
          </template>
          <template v-if="variant === 'search'" #search>
            <SearchView v-model="query" placeholder="Find a trail" ariaLabel="Find a trail">
              <ul v-if="results.length" class="trail-results">
                <li v-for="stop in results" :key="stop">{{ stop }}</li>
              </ul>
              <p v-else class="trail-results">No trails found.</p>
            </SearchView>
          </template>
          <template v-else #actions>
            <IconButton ariaLabel="Save trail" toggle>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M7 4h10v16l-5-4-5 4z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" /></svg>
              <template #selected>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4h10v16l-5-4-5 4z" /></svg>
              </template>
            </IconButton>
            <IconButton v-if="variant === 'center-aligned'" ariaLabel="Pin trail" toggle>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 10a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" /></svg>
            </IconButton>
          </template>
        </AppBar>
        <ol v-if="subtitle" class="trail-stops">
          <li v-for="stop in stops" :key="stop">{{ stop }}</li>
        </ol>
      </div>
    </section>
  </div>
</template>

<style scoped>
.app-bar-sample {
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-large);
}

.app-bar-sample-scroll {
  block-size: 17rem;
  overflow: auto;
  border-radius: var(--md-sys-shape-corner-large);
  background: var(--md-sys-color-surface);
}

.app-bar-sample:not(.app-bar-sample-scroll) > :deep([data-slot="app-bar"]) {
  border-radius: inherit;
}

.trail-stops,
.trail-results {
  display: grid;
  padding: 8px 16px;
}

.trail-results li {
  padding: 12px 8px;
}

.trail-results li + li {
  border-block-start: 1px solid var(--md-sys-color-outline-variant);
}

.trail-stops li {
  padding: 16px;
  border-block-end: 1px solid var(--md-sys-color-outline-variant);
  min-block-size: 6rem;
}
</style>
