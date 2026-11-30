<script setup lang="ts">
import { Slider } from '@southneuhof/loom-m3-vue/components/slider/index'
import { ref } from 'vue'

const volume = ref([4])
const range = ref([20, 75])
</script>

<template>
  <div class="grid gap-6 sm:grid-cols-2">
    <div class="grid gap-3">
      <h4 class="m3-title-medium">Volume</h4>
      <Slider v-model="volume" :max="10" show-stops ariaLabel="Volume" />
    </div>
    <div class="grid gap-3">
      <h4 class="m3-title-medium">Price range</h4>
      <Slider v-model="range" :step="5" show-stops ariaLabel="Price" />
    </div>
  </div>
</template>
