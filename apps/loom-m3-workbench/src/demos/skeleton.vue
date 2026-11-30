<script setup lang="ts">
import { Divider } from '@southneuhof/loom-m3-vue/components/divider/index'
import { Skeleton } from '@southneuhof/loom-m3-vue/components/skeleton/index'
</script>

<template>
  <div class="flex min-h-24 items-center gap-4 rounded-m3-md border border-outline-variant p-4">
    <Skeleton shape="full" class="size-12 shrink-0" />
    <Divider orientation="vertical" />
    <div class="grid w-full gap-3">
      <Skeleton shape="sm" class="h-5 w-3/5" />
      <Skeleton shape="xs" class="h-3 w-full" />
      <Skeleton shape="xs" class="h-3 w-4/5" />
    </div>
  </div>
</template>
