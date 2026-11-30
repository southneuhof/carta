<script setup lang="ts">
import { IconButton, type IconButtonProps } from '@southneuhof/loom-m3-vue/components/icon-button/index'
import { ref } from 'vue'

const iconVariants = ['filled', 'tonal', 'outlined', 'standard'] as const satisfies readonly IconButtonProps['variant'][]
const sizes = ['xs', 'sm', 'md'] as const
const widths = ['narrow', 'default', 'wide'] as const
const star = 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'
const favorite = ref(false)
</script>

<template>
  <div class="grid gap-6">
    <div class="flex flex-wrap items-center gap-4">
      <div v-for="variant in iconVariants" :key="variant" class="grid justify-items-center gap-2">
        <IconButton :variant="variant" :ariaLabel="`${variant} star`">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path :d="star" />
          </svg>
        </IconButton>
        <span class="m3-label-medium capitalize">{{ variant }}</span>
      </div>
    </div>

    <div class="grid w-fit grid-cols-[auto_repeat(3,minmax(0,1fr))] items-center justify-items-center gap-3">
      <span></span>
      <span v-for="width in widths" :key="width" class="m3-label-medium capitalize">{{ width }}</span>
      <template v-for="size in sizes" :key="size">
        <span class="m3-label-medium uppercase">{{ size }}</span>
        <IconButton
          v-for="width in widths"
          :key="width"
          :size="size"
          :width="width"
          :ariaLabel="`${size} ${width} add`"
          variant="tonal"
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z" />
          </svg>
        </IconButton>
      </template>
    </div>

    <div class="flex flex-wrap items-center gap-4">
      <IconButton v-model:selected="favorite" toggle shape="square" variant="filled" ariaLabel="Favorite">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
          <path :d="star" />
        </svg>
        <template #selected>
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path :d="star" />
          </svg>
        </template>
      </IconButton>

      <IconButton v-for="variant in iconVariants" :key="variant" :variant="variant" :ariaLabel="`Disabled ${variant} star`" disabled>
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path :d="star" />
        </svg>
      </IconButton>
    </div>
  </div>
</template>
