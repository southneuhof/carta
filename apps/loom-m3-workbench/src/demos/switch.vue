<script setup lang="ts">
import { Switch } from '@southneuhof/loom-m3-vue/components/switch/index'
</script>

<template>
  <div class="grid justify-items-start gap-4">
    <h4 class="m3-title-medium">Switches</h4>
    <Switch label="Notifications" />
    <Switch label="Sync automatically" show-icons />
    <Switch label="Offline mode" disabled />
  </div>
</template>
