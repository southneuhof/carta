<script setup lang="ts">
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger,
} from '@southneuhof/loom-m3-vue/components/select/index'
</script>

<template>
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
</template>
