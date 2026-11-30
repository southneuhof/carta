<script setup lang="ts">
import { Badge } from '@southneuhof/loom-m3-vue/components/badge/index'
</script>

<template>
  <div class="flex flex-wrap items-center gap-4">
    <Badge :count="8" v-bind="{ 'aria-label': '8 unread' }" />
    <Badge :count="1000" />
    <Badge dot v-bind="{ 'aria-label': 'Unread' }" />
  </div>
</template>
