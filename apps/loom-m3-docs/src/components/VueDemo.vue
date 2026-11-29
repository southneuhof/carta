<script setup lang="ts">
import { defineAsyncComponent, type Component } from 'vue'

const { demo } = defineProps<{ demo: string }>()
const demos = import.meta.glob<Component>('../../../loom-m3-workbench/src/demos/*.vue', { import: 'default' })
const load = demos[`../../../loom-m3-workbench/src/demos/${demo}.vue`]
const Demo = defineAsyncComponent(load)
</script>

<template>
  <Demo />
</template>
