<script setup lang="ts">
import { Card } from '@southneuhof/loom-m3-vue/components/card/index'

const cardVariants = ['elevated', 'filled', 'outlined'] as const
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-3">
    <Card v-for="variant in cardVariants" :key="variant" :variant="variant" as="article" class="min-h-28 justify-between gap-4 p-4">
      <template #header>
        <h4 class="m3-title-medium capitalize">{{ variant }}</h4>
      </template>
      <template #footer>
        <p class="m3-body-medium text-on-surface-variant">Project notes</p>
      </template>
    </Card>
  </div>
</template>
