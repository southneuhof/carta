<script setup lang="ts">
import { LoadingIndicator } from '@southneuhof/loom-m3-vue/components/loading-indicator/index'

const sizes = ['sm', 'md', 'lg'] as const
</script>

<template>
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
</template>
