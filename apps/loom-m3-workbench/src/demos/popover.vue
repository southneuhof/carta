<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3-vue/components/button/index'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@southneuhof/loom-m3-vue/components/popover/index'
</script>

<template>
  <Popover>
    <PopoverTrigger as-child><Button variant="tonal">Project details</Button></PopoverTrigger>
    <PopoverContent align="start" class="grid w-64 gap-3 m3-body-medium" v-bind="{ 'aria-label': 'Project details' }">
      <p>Project Atlas</p>
      <p class="text-on-surface-variant">Access is limited to project members.</p>
      <PopoverClose as-child><Button variant="text" class="justify-self-start">Close</Button></PopoverClose>
    </PopoverContent>
  </Popover>
</template>
