<script setup lang="ts">
import DatePickerDemo from '../demos/date-picker.vue'
import TimePickerDemo from '../demos/time-picker.vue'
</script>

<template>
  <section id="pickers" aria-labelledby="pickers-title" class="grid gap-5 pb-12">
    <h2 id="pickers-title" class="m3-headline-large-emphasized mb-1">Pickers</h2>

    <section class="component-panel" aria-labelledby="date-pickers-title">
      <h3 id="date-pickers-title" class="m3-title-large-emphasized">Date pickers</h3>
      <DatePickerDemo group="dates" />
    </section>

    <section class="component-panel" aria-labelledby="range-pickers-title">
      <h3 id="range-pickers-title" class="m3-title-large-emphasized">Date range pickers</h3>
      <DatePickerDemo group="ranges" />
    </section>

    <section class="component-panel" aria-labelledby="time-pickers-title">
      <h3 id="time-pickers-title" class="m3-title-large-emphasized">Time pickers</h3>
      <TimePickerDemo />
    </section>
  </section>
</template>
