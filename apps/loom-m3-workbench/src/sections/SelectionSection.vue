<script setup lang="ts">
import {
  Checkbox, Chip, ChipGroup, Combobox, ComboboxAnchor, ComboboxCancel, ComboboxContent, ComboboxEmpty,
  ComboboxInput, ComboboxItem, ComboboxTrigger, RadioGroup, RadioGroupItem, Select, SelectContent,
  SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, Slider, Switch, Textarea, TextField, DatePicker,
} from '@southneuhof/loom-m3'
import { ref } from 'vue'

const shared = ref<boolean | 'indeterminate'>('indeterminate')
const singleFilter = ref<string | string[]>('All')
const multiFilter = ref<string | string[]>(['Available'])
const guests = ref(['Avery', 'Sam'])
const cities = ['Barcelona', 'Berlin', 'Copenhagen', 'Lisbon', 'Oslo', 'Stockholm']
const selectedCities = ref<string[]>(['Berlin'])
const volume = ref([4])
const range = ref([20, 75])
const startDate = ref<string>()
const dueDate = ref<string>()

function updateCities(value: string | string[] | undefined) {
  if (Array.isArray(value)) selectedCities.value = value
}
</script>

<template>
  <section id="selection" aria-labelledby="selection-title" class="grid gap-5 pb-12">
    <h2 id="selection-title" class="m3-headline-large-emphasized mb-1">Selection</h2>

    <section class="component-panel" aria-labelledby="text-fields-title">
      <h3 id="text-fields-title" class="m3-title-large-emphasized">Text fields</h3>
      <div class="grid items-start gap-6 sm:grid-cols-2">
        <TextField label="Project name" supporting-text="Appears on the project page." :max-length="32" show-counter />
        <TextField variant="filled" label="Email address" type="email" autocomplete="email">
          <template #leading>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
          </template>
          <template #trailing>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 11v5m0-8v1" />
            </svg>
          </template>
        </TextField>
        <TextField label="Budget" prefix="$" suffix="USD" placeholder="0.00" inputmode="decimal" />
        <TextField label="Workspace URL" error-text="Enter a valid URL." model-value="workspace" />
        <TextField variant="filled" label="Workspace ID" model-value="WS-207" disabled />
      </div>
    </section>

    <section class="component-panel" aria-labelledby="textareas-title">
      <h3 id="textareas-title" class="m3-title-large-emphasized">Textareas</h3>
      <div class="grid items-start gap-6 sm:grid-cols-2">
        <Textarea label="Description" :max-length="180" show-counter />
        <Textarea variant="filled" label="Notes" supporting-text="The field grows as you add lines." auto-resize />
      </div>
    </section>

    <section class="component-panel" aria-labelledby="choice-controls-title">
      <h3 id="choice-controls-title" class="m3-title-large-emphasized">Checkboxes, radio buttons, and switches</h3>
      <div class="grid items-start gap-6 lg:grid-cols-3">
        <div class="grid justify-items-start gap-2">
          <h4 class="m3-title-medium">Checkboxes</h4>
          <Checkbox label="Include files" :model-value="true" />
          <Checkbox v-model="shared" label="Shared folders" />
          <Checkbox label="Accept terms" error required />
          <Checkbox label="Archived files" disabled />
        </div>
        <div class="grid gap-3">
          <h4 class="m3-title-medium">Radio buttons</h4>
          <RadioGroup aria-label="Delivery" default-value="standard">
            <RadioGroupItem value="standard" label="Standard delivery" />
            <RadioGroupItem value="express" label="Express delivery" />
          </RadioGroup>
          <RadioGroup aria-label="Billing period" orientation="horizontal" default-value="monthly" class="gap-2">
            <RadioGroupItem value="monthly" label="Monthly" />
            <RadioGroupItem value="yearly" label="Yearly" />
          </RadioGroup>
        </div>
        <div class="grid justify-items-start gap-4">
          <h4 class="m3-title-medium">Switches</h4>
          <Switch label="Notifications" />
          <Switch label="Sync automatically" show-icons />
          <Switch label="Offline mode" disabled />
        </div>
      </div>
    </section>

    <section class="component-panel" aria-labelledby="chips-title">
      <h3 id="chips-title" class="m3-title-large-emphasized">Chips</h3>
      <div class="grid gap-6 sm:grid-cols-2">
        <div class="grid content-start gap-3">
          <h4 class="m3-title-medium">Actions and suggestions</h4>
          <ChipGroup aria-label="Actions and suggestions">
            <Chip>Open calendar</Chip>
            <Chip variant="suggestion" elevated>Try a different date</Chip>
          </ChipGroup>
        </div>
        <div class="grid content-start gap-3">
          <h4 class="m3-title-medium">Single filter</h4>
          <ChipGroup v-model="singleFilter" selection="single" aria-label="File type">
            <Chip v-for="filter in ['All', 'Images', 'Videos']" :key="filter" variant="filter" :value="filter">{{ filter }}</Chip>
          </ChipGroup>
        </div>
        <div class="grid content-start gap-3">
          <h4 class="m3-title-medium">Multiple filters</h4>
          <ChipGroup v-model="multiFilter" selection="multiple" aria-label="Stock filters">
            <Chip v-for="filter in ['Available', 'On sale', 'Local']" :key="filter" variant="filter" :value="filter">{{ filter }}</Chip>
          </ChipGroup>
        </div>
        <div class="grid content-start gap-3">
          <h4 class="m3-title-medium">Removable inputs</h4>
          <ChipGroup aria-label="Guests">
            <Chip v-for="guest in guests" :key="guest" variant="input" removable @remove="guests = guests.filter(name => name !== guest)">
              {{ guest }}
            </Chip>
          </ChipGroup>
          <button v-if="guests.length < 2" type="button" class="w-fit text-primary m3-label-large m3-focus-ring" @click="guests = ['Avery', 'Sam']">
            Restore guests
          </button>
        </div>
      </div>
    </section>

    <section class="component-panel" aria-labelledby="selects-title">
      <h3 id="selects-title" class="m3-title-large-emphasized">Select</h3>
      <div class="grid items-start gap-6 sm:grid-cols-2">
        <Select>
          <SelectTrigger label="Delivery method" placeholder="Choose a method" />
          <SelectContent align="start" :side-offset="4">
            <SelectItem value="standard">Standard</SelectItem>
            <SelectItem value="express">Express</SelectItem>
          </SelectContent>
        </Select>
        <Select default-value="weekly">
          <SelectTrigger variant="filled" label="Digest frequency" />
          <SelectContent align="start" :side-offset="4">
            <SelectItem value="daily">Daily</SelectItem>
            <SelectItem value="weekly">Weekly</SelectItem>
          </SelectContent>
        </Select>
        <Select>
          <SelectTrigger label="Office" placeholder="Choose an office" />
          <SelectContent align="start" :side-offset="4">
            <SelectGroup>
              <SelectLabel>West</SelectLabel>
              <SelectItem value="lisbon">Lisbon</SelectItem>
              <SelectItem value="barcelona">Barcelona</SelectItem>
            </SelectGroup>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>North</SelectLabel>
              <SelectItem value="oslo">Oslo</SelectItem>
              <SelectItem value="stockholm">Stockholm</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
        <Select required>
          <SelectTrigger label="Time zone" error-text="Select a time zone." />
          <SelectContent align="start" :side-offset="4">
            <SelectItem value="utc">UTC</SelectItem>
            <SelectItem value="cet">Central European Time</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </section>

    <section class="component-panel" aria-labelledby="comboboxes-title">
      <h3 id="comboboxes-title" class="m3-title-large-emphasized">Combobox</h3>
      <div class="grid items-start gap-6 sm:grid-cols-2">
        <div class="grid gap-2">
          <label for="office-search" class="m3-label-large">Search for an office</label>
          <Combobox>
            <ComboboxAnchor>
              <ComboboxInput id="office-search" placeholder="Search cities" />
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
              <ComboboxInput id="city-search" placeholder="Add cities" />
              <ComboboxCancel />
              <ComboboxTrigger />
            </ComboboxAnchor>
            <ComboboxContent align="start" :side-offset="4">
              <ComboboxEmpty>No matching cities</ComboboxEmpty>
              <ComboboxItem v-for="city in cities" :key="city" :value="city">{{ city }}</ComboboxItem>
            </ComboboxContent>
          </Combobox>
          <ChipGroup v-if="selectedCities.length" aria-label="Selected cities" class="gap-y-4 pt-2">
            <Chip v-for="city in selectedCities" :key="city" variant="input" removable @remove="selectedCities = selectedCities.filter(name => name !== city)">
              {{ city }}
            </Chip>
          </ChipGroup>
        </div>
      </div>
    </section>
    <section class="component-panel" aria-labelledby="sliders-title">
      <h3 id="sliders-title" class="m3-title-large-emphasized">Sliders</h3>
      <div class="grid gap-6 sm:grid-cols-2">
        <div class="grid gap-3">
          <h4 class="m3-title-medium">Volume</h4>
          <Slider v-model="volume" :max="10" show-stops aria-label="Volume" />
        </div>
        <div class="grid gap-3">
          <h4 class="m3-title-medium">Price range</h4>
          <Slider v-model="range" :step="5" show-stops aria-label="Price" />
        </div>
      </div>
    </section>

    <section class="component-panel" aria-labelledby="date-pickers-title">
      <h3 id="date-pickers-title" class="m3-title-large-emphasized">Date pickers</h3>
      <div class="grid items-start gap-6 lg:grid-cols-2">
        <div class="grid gap-3">
          <h4 class="m3-title-medium">Start date</h4>
          <DatePicker v-model="startDate" label="Start date" :supporting-text="startDate" />
        </div>
        <DatePicker v-model="dueDate" mode="modal" label="Due date" :min-value="startDate" class="mt-3" />
      </div>
    </section>
  </section>
</template>
