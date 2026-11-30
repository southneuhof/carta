<script setup lang="ts">
import LoadingIndicatorDemo from '../demos/loading-indicator.vue'
import ProgressDemo from '../demos/progress.vue'
import SnackbarDemo from '../demos/snackbar.vue'
</script>

<template>
  <section id="communication" aria-labelledby="communication-title" class="grid gap-5 pb-12">
    <h2 id="communication-title" class="m3-headline-large-emphasized mb-1">Communication</h2>

    <section class="component-panel" aria-labelledby="loading-indicators-title">
      <h3 id="loading-indicators-title" class="m3-title-large-emphasized">Loading indicators</h3>
      <LoadingIndicatorDemo />
    </section>

    <section class="component-panel" aria-labelledby="progress-indicators-title">
      <h3 id="progress-indicators-title" class="m3-title-large-emphasized">Progress indicators</h3>
      <ProgressDemo />
    </section>

    <section class="component-panel" aria-labelledby="snackbar-title">
      <h3 id="snackbar-title" class="m3-title-large-emphasized">Snackbar</h3>
      <SnackbarDemo />
    </section>
  </section>
</template>
