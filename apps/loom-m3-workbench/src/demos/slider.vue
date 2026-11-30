<script setup lang="ts">
import type { ActionSize } from '@southneuhof/loom-m3-core'
import { Slider } from '@southneuhof/loom-m3-vue/components/slider/index'
import { ref } from 'vue'

const volume = ref([4])
const range = ref([20, 75])
const balance = ref([-25])
const sizedSliders = ref<{ size: ActionSize; value: number[] }[]>([
  { size: 'xs', value: [65] },
  { size: 'sm', value: [65] },
  { size: 'md', value: [65] },
  { size: 'lg', value: [65] },
  { size: 'xl', value: [65] },
])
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
    <div class="grid content-start gap-3">
      <h4 class="m3-title-medium">Audio balance</h4>
      <Slider v-model="balance" centered :min="-100" :max="100" :step="25" show-stops ariaLabel="Audio balance" />
    </div>
    <div class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1">
      <template v-for="slider in sizedSliders" :key="slider.size">
        <span class="m3-label-large uppercase">{{ slider.size }}</span>
        <Slider v-model="slider.value" :size="slider.size" :aria-label="`Volume, ${slider.size}`">
          <template #inset-icon>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z" />
            </svg>
          </template>
        </Slider>
      </template>
    </div>
  </div>
</template>
