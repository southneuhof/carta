<script setup lang="ts">
import { DatePicker, DateRangePicker } from '@southneuhof/loom-m3-vue/components/date-picker/index'
import { ref } from 'vue'

defineProps<{ group?: 'dates' | 'ranges' }>()

const inlineDate = ref<string | undefined>('2026-11-12')
const dockedDate = ref<string | undefined>('2026-11-12')
const modalDate = ref<string | undefined>('2026-11-12')
const inputDate = ref<string | undefined>('2026-11-12')
const dockedRange = ref<[string, string] | undefined>(['2026-11-12', '2026-11-18'])
const modalRange = ref<[string, string] | undefined>(['2026-11-12', '2026-11-18'])
const inputRange = ref<[string, string] | undefined>(['2026-11-12', '2026-11-18'])
const week = ref<[string, string] | undefined>(['2026-11-09', '2026-11-15'])
</script>

<template>
  <div v-if="group !== 'ranges'" class="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
    <div class="grid grid-cols-1 min-w-0 gap-3">
      <h4 class="m3-title-medium">Inline calendar</h4>
      <div class="overflow-x-auto">
        <DatePicker v-model="inlineDate" label="Inline date" />
      </div>
    </div>
    <div class="grid min-w-0 gap-5">
      <DatePicker v-model="dockedDate" mode="docked" label="Docked date" min-value="2026-11-01" />
      <DatePicker v-model="modalDate" mode="modal" label="Modal date" />
      <DatePicker v-model="inputDate" mode="modal-input" label="Modal date input" />
    </div>
  </div>

  <h3 v-if="!group" class="m3-title-large mt-6 mb-3">Date range pickers</h3>
  <div v-if="group !== 'dates'" class="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
    <DateRangePicker v-model="dockedRange" mode="docked" label="Docked date range" />
    <DateRangePicker v-model="modalRange" mode="modal" label="Modal date range" />
    <DateRangePicker v-model="inputRange" mode="modal-input" label="Modal range input" />
    <DateRangePicker v-model="week" mode="docked" unit="week" locale="en-GB" label="Week" />
  </div>
</template>
