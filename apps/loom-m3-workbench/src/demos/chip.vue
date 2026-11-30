<script setup lang="ts">
import { Chip, ChipGroup } from '@southneuhof/loom-m3-vue/components/chip/index'
import { ref } from 'vue'

const singleFilter = ref<string | string[] | undefined>('All')
const multiFilter = ref<string | string[] | undefined>(['Available'])
const guests = ref(['Avery', 'Sam'])
</script>

<template>
  <div class="grid gap-6 sm:grid-cols-2">
    <div class="grid content-start gap-3">
      <h4 class="m3-title-medium">Actions and suggestions</h4>
      <ChipGroup v-bind="{ 'aria-label': 'Actions and suggestions' }">
        <Chip>Open calendar</Chip>
        <Chip variant="suggestion" elevated>Try a different date</Chip>
      </ChipGroup>
    </div>
    <div class="grid content-start gap-3">
      <h4 class="m3-title-medium">Single filter</h4>
      <ChipGroup v-model="singleFilter" selection="single" v-bind="{ 'aria-label': 'File type' }">
        <Chip v-for="filter in ['All', 'Images', 'Videos']" :key="filter" variant="filter" :value="filter">{{ filter }}</Chip>
      </ChipGroup>
    </div>
    <div class="grid content-start gap-3">
      <h4 class="m3-title-medium">Multiple filters</h4>
      <ChipGroup v-model="multiFilter" selection="multiple" v-bind="{ 'aria-label': 'Stock filters' }">
        <Chip v-for="filter in ['Available', 'On sale', 'Local']" :key="filter" variant="filter" :value="filter">{{ filter }}</Chip>
      </ChipGroup>
    </div>
    <div class="grid content-start gap-3">
      <h4 class="m3-title-medium">Removable inputs</h4>
      <ChipGroup v-bind="{ 'aria-label': 'Guests' }">
        <Chip v-for="guest in guests" :key="guest" variant="input" removable @remove="guests = guests.filter(name => name !== guest)">
          {{ guest }}
        </Chip>
      </ChipGroup>
      <button v-if="guests.length < 2" type="button" class="w-fit text-primary m3-label-large m3-focus-ring" @click="guests = ['Avery', 'Sam']">
        Restore guests
      </button>
    </div>
  </div>
</template>
