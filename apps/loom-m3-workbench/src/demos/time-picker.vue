<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3-vue/components/button/index'
import { DialogTrigger } from '@southneuhof/loom-m3-vue/components/dialog/index'
import { TimePicker, TimePickerDialog } from '@southneuhof/loom-m3-vue/components/time-picker/index'
import { ref } from 'vue'

const dialTime = ref<string | undefined>('14:30:15')
const inputTime = ref<string | undefined>('09:15:00')
const scrollTime = ref<string | undefined>('08:30:00')
</script>

<template>
  <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] items-start gap-8">
    <div class="grid justify-items-start gap-3">
      <h4 class="m3-title-medium">Dial</h4>
      <TimePickerDialog v-model="dialTime" :hour-cycle="24">
        <template #trigger>
          <DialogTrigger as-child>
            <Button variant="outlined">Choose time</Button>
          </DialogTrigger>
        </template>
      </TimePickerDialog>
      <output class="m3-body-medium tabular-nums" aria-label="Confirmed dial time">{{ dialTime }}</output>
    </div>
    <div class="grid min-w-0 justify-items-start gap-3">
      <h4 class="m3-title-medium">Numeric input</h4>
      <TimePicker v-model="inputTime" mode="input" :hour-cycle="24" />
    </div>
    <div class="grid min-w-0 justify-items-start gap-3">
      <h4 class="m3-title-medium">Scroll</h4>
      <TimePicker v-model="scrollTime" mode="scroll" :hour-cycle="12" />
    </div>
  </div>
</template>
