<script setup lang="ts">
import { RadioGroup, RadioGroupItem } from '@southneuhof/loom-m3-vue/components/radio-group/index'
</script>

<template>
  <div class="grid gap-3">
    <h4 class="m3-title-medium">Radio buttons</h4>
    <RadioGroup v-bind="{ 'aria-label': 'Delivery' }" default-value="standard">
      <RadioGroupItem value="standard" label="Standard delivery" />
      <RadioGroupItem value="express" label="Express delivery" />
    </RadioGroup>
    <RadioGroup v-bind="{ 'aria-label': 'Billing period' }" orientation="horizontal" default-value="monthly" class="gap-2">
      <RadioGroupItem value="monthly" label="Monthly" />
      <RadioGroupItem value="yearly" label="Yearly" />
    </RadioGroup>
  </div>
</template>
