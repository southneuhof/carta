<script setup lang="ts">
import { Button, type ButtonProps } from '@southneuhof/loom-m3-vue/components/button/index'
import { ref } from 'vue'

const buttonVariants = ['elevated', 'filled', 'tonal', 'outlined', 'text'] as const satisfies readonly ButtonProps['variant'][]
const buttonSizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const pinned = ref(false)
const saved = ref(false)
</script>

<template>
  <div class="grid gap-6">
    <div class="flex flex-wrap items-center justify-center gap-4">
      <Button v-for="variant in buttonVariants" :key="variant" :variant="variant" class="capitalize">
        {{ variant }}
      </Button>
    </div>

    <div class="flex flex-wrap items-center justify-center gap-4">
      <Button v-for="size in buttonSizes" :key="size" :size="size" variant="tonal" class="uppercase">
        {{ size }}
      </Button>
    </div>

    <div class="flex flex-wrap items-center justify-center gap-4">
      <Button v-model:selected="pinned" toggle>
        <template #leading>
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="m16 9 3 3v2h-6v7l-1 1-1-1v-7H5v-2l3-3V4H6V2h12v2h-2z" />
          </svg>
        </template>
        Pin
      </Button>

      <Button v-model:selected="saved" variant="outlined" shape="square" toggle>
        Save
        <template #trailing>
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="m9 16.17-4.17-4.17-1.42 1.41L9 19 21 7l-1.41-1.41z" />
          </svg>
        </template>
      </Button>

      <Button disabled>Disabled</Button>
      <Button variant="outlined" disabled>Disabled outline</Button>
    </div>
  </div>
</template>
