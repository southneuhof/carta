<script setup lang="ts">
import { Divider } from '@southneuhof/loom-m3-vue/components/divider/index'
</script>

<template>
  <div class="grid gap-4 m3-body-medium">
    <div class="grid gap-3">
      <span>Inbox</span>
      <Divider />
      <span>Project updates</span>
    </div>
    <div class="flex gap-3">
      <span>Open items</span>
      <Divider orientation="vertical" />
      <span>Completed items</span>
    </div>
  </div>
</template>
