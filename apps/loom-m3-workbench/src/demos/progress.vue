<script setup lang="ts">
import { CircularProgress, LinearProgress } from '@southneuhof/loom-m3-vue/components/progress/index'
</script>

<template>
  <div class="grid gap-6 md:grid-cols-2">
    <div class="grid content-start gap-4">
      <h4 class="m3-title-medium">Linear</h4>
      <div class="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-5 m3-body-medium">
        <span>Determinate</span><LinearProgress :model-value="60" ariaLabel="Linear determinate" />
        <span>Indeterminate</span><LinearProgress ariaLabel="Linear indeterminate" />
        <span>Wavy</span><LinearProgress :model-value="45" wavy ariaLabel="Linear wavy" />
      </div>
    </div>
    <div class="grid content-start gap-4">
      <h4 class="m3-title-medium">Circular</h4>
      <div class="flex flex-wrap items-center gap-5">
        <CircularProgress :model-value="65" ariaLabel="Circular determinate" />
        <CircularProgress ariaLabel="Circular indeterminate" />
      </div>
      <div class="flex flex-wrap items-center gap-5">
        <CircularProgress :model-value="65" wavy ariaLabel="Circular wavy determinate" />
        <CircularProgress wavy ariaLabel="Circular wavy indeterminate" />
      </div>
    </div>
  </div>
</template>
