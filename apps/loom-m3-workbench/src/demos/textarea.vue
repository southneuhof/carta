<script setup lang="ts">
import { Textarea } from '@southneuhof/loom-m3/components/textarea/index.ts'
</script>

<template>
  <div class="grid items-start gap-6 sm:grid-cols-2">
    <Textarea label="Description" :max-length="180" show-counter />
    <Textarea variant="filled" label="Notes" supporting-text="The field grows as you add lines." auto-resize />
  </div>
</template>
