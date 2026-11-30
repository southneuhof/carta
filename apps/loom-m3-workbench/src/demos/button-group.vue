<script setup lang="ts">
import { ButtonGroup, ButtonGroupItem } from '@southneuhof/loom-m3-vue/components/button-group/index'
import { reactive, ref } from 'vue'

const sizes = ['xs', 'sm', 'md'] as const
const periods = ['Day', 'Week', 'Month']
const emphasis = ['Bold', 'Italic', 'Underline']
const standardSingle = ref<string | string[] | undefined>('Week')
const standardMultiple = ref<string | string[] | undefined>(['Bold'])
const connectedSingle = reactive<Record<(typeof sizes)[number], string | string[] | undefined>>({
  xs: 'Day',
  sm: 'Week',
  md: 'Month',
})
const connectedMultiple = reactive<Record<(typeof sizes)[number], string | string[] | undefined>>({
  xs: ['Bold'],
  sm: ['Italic'],
  md: ['Underline'],
})
const actionCount = ref(0)
const lastAction = ref('')

function recordAction(action: string) {
  actionCount.value++
  lastAction.value = action
}
</script>

<template>
  <div class="grid gap-6">
    <div class="group-samples">
      <div class="grid justify-items-start gap-3">
        <h3 class="m3-title-medium">Single select</h3>
        <span class="m3-label-medium text-on-surface-variant">Standard</span>
        <ButtonGroup v-model="standardSingle" v-bind="{ 'aria-label': 'Standard time range' }">
          <ButtonGroupItem v-for="period in periods" :key="period" :value="period">{{ period }}</ButtonGroupItem>
        </ButtonGroup>

        <span class="m3-label-medium text-on-surface-variant">Connected</span>
        <ButtonGroup
          v-for="size in sizes"
          :key="size"
          v-model="connectedSingle[size]"
          :size="size"
          v-bind="{ 'aria-label': `${size} connected time range` }"
          variant="connected"
        >
          <ButtonGroupItem v-for="period in periods" :key="period" :value="period">{{ period }}</ButtonGroupItem>
        </ButtonGroup>
      </div>

      <div class="grid justify-items-start gap-3">
        <h3 class="m3-title-medium">Multiple select</h3>
        <span class="m3-label-medium text-on-surface-variant">Standard</span>
        <ButtonGroup v-model="standardMultiple" type="multiple" v-bind="{ 'aria-label': 'Standard text styles' }">
          <ButtonGroupItem v-for="style in emphasis" :key="style" :value="style">{{ style }}</ButtonGroupItem>
        </ButtonGroup>

        <span class="m3-label-medium text-on-surface-variant">Connected</span>
        <ButtonGroup
          v-for="size in sizes"
          :key="size"
          v-model="connectedMultiple[size]"
          :size="size"
          v-bind="{ 'aria-label': `${size} connected text styles` }"
          variant="connected"
          type="multiple"
        >
          <ButtonGroupItem v-for="style in emphasis" :key="style" :value="style">{{ style }}</ButtonGroupItem>
        </ButtonGroup>
      </div>
    </div>

    <div class="grid justify-items-start gap-3">
      <h3 class="m3-title-medium">Actions only</h3>
      <ButtonGroup type="none" v-bind="{ 'aria-label': 'History actions' }">
        <ButtonGroupItem
          v-for="action in ['Undo', 'Redo']"
          :key="action"
          v-bind="{ onClick: () => recordAction(action) }"
        >
          {{ action }}
        </ButtonGroupItem>
      </ButtonGroup>
      <output v-if="lastAction" class="m3-body-medium">{{ lastAction }} · {{ actionCount }}</output>
    </div>
  </div>
</template>

<style scoped>
.group-samples {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: 24px;
}

.group-samples :deep([data-slot='button-group']) {
  max-width: 100%;
  overflow-wrap: anywhere;
}

@media (max-width: 520px) {
  .group-samples :deep([data-size='md'] > [data-slot='button-group-item']) {
    flex-shrink: 1;
    min-width: 0;
    white-space: normal;
  }
}
</style>
