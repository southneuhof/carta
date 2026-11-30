<script setup lang="ts">
import { Chip, ChipGroup } from '@southneuhof/loom-m3-vue/components/chip/index'
import {
  Combobox, ComboboxAnchor, ComboboxCancel, ComboboxContent, ComboboxEmpty,
  ComboboxInput, ComboboxItem, ComboboxTrigger,
} from '@southneuhof/loom-m3-vue/components/combobox/index'
import { ref } from 'vue'

const cities = ['Barcelona', 'Berlin', 'Copenhagen', 'Lisbon', 'Oslo', 'Stockholm']
const selectedCities = ref<string[]>(['Berlin'])

function updateCities(value: string | string[] | undefined) {
  if (Array.isArray(value)) selectedCities.value = value
}
</script>

<template>
  <div class="grid items-start gap-6 sm:grid-cols-2">
    <div class="grid gap-2">
      <label for="office-search" class="m3-label-large">Search for an office</label>
      <Combobox>
        <ComboboxAnchor>
          <ComboboxInput v-bind="{ id: 'office-search', placeholder: 'Search cities' }" />
          <ComboboxCancel />
          <ComboboxTrigger />
        </ComboboxAnchor>
        <ComboboxContent align="start" :side-offset="4">
          <ComboboxEmpty>No matching cities</ComboboxEmpty>
          <ComboboxItem v-for="city in cities" :key="city" :value="city">{{ city }}</ComboboxItem>
        </ComboboxContent>
      </Combobox>
    </div>
    <div class="grid gap-2">
      <label for="city-search" class="m3-label-large">Search for multiple cities</label>
      <Combobox :model-value="selectedCities" multiple @update:model-value="updateCities">
        <ComboboxAnchor variant="filled">
          <ComboboxInput v-bind="{ id: 'city-search', placeholder: 'Add cities' }" />
          <ComboboxCancel />
          <ComboboxTrigger />
        </ComboboxAnchor>
        <ComboboxContent align="start" :side-offset="4">
          <ComboboxEmpty>No matching cities</ComboboxEmpty>
          <ComboboxItem v-for="city in cities" :key="city" :value="city">{{ city }}</ComboboxItem>
        </ComboboxContent>
      </Combobox>
      <ChipGroup v-if="selectedCities.length" v-bind="{ 'aria-label': 'Selected cities' }" class="gap-y-4 pt-2">
        <Chip v-for="city in selectedCities" :key="city" variant="input" removable @remove="selectedCities = selectedCities.filter(name => name !== city)">
          {{ city }}
        </Chip>
      </ChipGroup>
    </div>
  </div>
</template>
