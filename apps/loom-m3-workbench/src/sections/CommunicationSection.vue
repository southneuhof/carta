<script setup lang="ts">
import { Button, CircularProgress, LinearProgress, LoadingIndicator, Snackbar } from '@southneuhof/loom-m3'
import { ref } from 'vue'

const sizes = ['sm', 'md', 'lg'] as const
const notices = {
  saved: { message: 'Changes saved', duration: 4000 },
  archived: { message: 'Draft archived', actionLabel: 'Undo', duration: 0 },
  restored: { message: 'Draft restored', duration: 4000 },
}
const notice = ref<keyof typeof notices>('saved')
const snackbarOpen = ref(false)

function showNotice(next: keyof typeof notices) {
  notice.value = next
  snackbarOpen.value = true
}
</script>

<template>
  <section id="communication" aria-labelledby="communication-title" class="grid gap-5 pb-12">
    <h2 id="communication-title" class="m3-headline-large-emphasized mb-1">Communication</h2>

    <section class="component-panel" aria-labelledby="loading-indicators-title">
      <h3 id="loading-indicators-title" class="m3-title-large-emphasized">Loading indicators</h3>
      <div class="grid gap-6 sm:grid-cols-2">
        <div class="grid gap-3">
          <h4 class="m3-title-medium">Uncontained</h4>
          <div class="flex items-center gap-4">
            <LoadingIndicator v-for="size in sizes" :key="size" :size="size" :label="`Loading, ${size}`" />
          </div>
        </div>
        <div class="grid gap-3">
          <h4 class="m3-title-medium">Contained</h4>
          <div class="flex items-center gap-4">
            <LoadingIndicator v-for="size in sizes" :key="size" :size="size" contained :label="`Contained loading, ${size}`" />
          </div>
        </div>
      </div>
    </section>

    <section class="component-panel" aria-labelledby="progress-indicators-title">
      <h3 id="progress-indicators-title" class="m3-title-large-emphasized">Progress indicators</h3>
      <div class="grid gap-6 md:grid-cols-2">
        <div class="grid content-start gap-4">
          <h4 class="m3-title-medium">Linear</h4>
          <div class="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-5 m3-body-medium">
            <span>Determinate</span><LinearProgress :model-value="60" aria-label="Linear determinate" />
            <span>Indeterminate</span><LinearProgress aria-label="Linear indeterminate" />
            <span>Wavy</span><LinearProgress :model-value="45" wavy aria-label="Linear wavy" />
          </div>
        </div>
        <div class="grid content-start gap-4">
          <h4 class="m3-title-medium">Circular</h4>
          <div class="flex flex-wrap items-center gap-5">
            <CircularProgress :model-value="65" aria-label="Circular determinate" />
            <CircularProgress aria-label="Circular indeterminate" />
          </div>
        </div>
      </div>
    </section>

    <section class="component-panel" aria-labelledby="snackbar-title">
      <h3 id="snackbar-title" class="m3-title-large-emphasized">Snackbar</h3>
      <div class="flex flex-wrap items-center gap-3">
        <Button variant="tonal" @click="showNotice('saved')">Save changes</Button>
        <Button variant="outlined" @click="showNotice('archived')">Archive draft</Button>
      </div>
      <div class="min-h-16">
        <Snackbar
          :key="notice"
          v-model:open="snackbarOpen"
          v-bind="notices[notice]"
          closable
          @action="showNotice('restored')"
        />
      </div>
    </section>
  </section>
</template>
