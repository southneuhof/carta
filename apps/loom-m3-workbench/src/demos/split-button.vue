<script setup lang="ts">
import { SplitButton, SplitButtonMenuItem, type SplitButtonProps } from '@southneuhof/loom-m3-vue/components/split-button/index'
import { ref } from 'vue'

const variants = ['elevated', 'filled', 'tonal', 'outlined'] as const satisfies readonly SplitButtonProps['variant'][]
const sizes = ['xs', 'sm', 'md'] as const
const menuActions = ['Save a copy', 'Export as PDF', 'Download']
const saves = ref(0)
const lastMenuAction = ref('')
</script>

<template>
  <div class="grid gap-6">
    <div class="flex flex-wrap items-center gap-4">
      <SplitButton
        v-for="variant in variants"
        :key="variant"
        :variant="variant"
        :menu-aria-label="`More ${variant} save options`"
        class="capitalize"
        @click="saves++"
      >
        {{ variant }}
        <template #menu>
          <SplitButtonMenuItem v-for="action in menuActions" :key="action" @select="lastMenuAction = action">
            {{ action }}
          </SplitButtonMenuItem>
        </template>
      </SplitButton>
    </div>

    <div class="flex flex-wrap items-center gap-4">
      <SplitButton
        v-for="size in sizes"
        :key="size"
        :size="size"
        :menu-aria-label="`More ${size} save options`"
        variant="tonal"
        @click="saves++"
      >
        Save {{ size }}
        <template #menu>
          <SplitButtonMenuItem v-for="action in menuActions" :key="action" @select="lastMenuAction = action">
            {{ action }}
          </SplitButtonMenuItem>
        </template>
      </SplitButton>
    </div>

    <output class="m3-body-medium">
      Saves {{ saves }}<template v-if="lastMenuAction"> · {{ lastMenuAction }}</template>
    </output>
  </div>
</template>
