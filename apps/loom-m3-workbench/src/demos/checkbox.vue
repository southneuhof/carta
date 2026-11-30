<script setup lang="ts">
import { Checkbox } from '@southneuhof/loom-m3-vue/components/checkbox/index'
import { ref } from 'vue'

const shared = ref<boolean | 'indeterminate'>('indeterminate')
</script>

<template>
  <div class="grid justify-items-start gap-2">
    <h4 class="m3-title-medium">Checkboxes</h4>
    <Checkbox label="Include files" :model-value="true" />
    <Checkbox v-model="shared" label="Shared folders" />
    <Checkbox label="Accept terms" error required />
    <Checkbox label="Archived files" disabled />
  </div>
</template>
