<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3/components/button/index.ts'
import { Toolbar } from '@southneuhof/loom-m3/components/toolbar/index.ts'
import { ToolbarButton } from 'reka-ui'
</script>

<template>
  <div class="grid justify-items-start gap-6">
    <Toolbar v-bind="{ 'aria-label': 'Edit selection' }">
      <ToolbarButton as-child><Button variant="text">Cut</Button></ToolbarButton>
      <ToolbarButton as-child><Button variant="text">Copy</Button></ToolbarButton>
      <ToolbarButton as-child><Button variant="text">Paste</Button></ToolbarButton>
    </Toolbar>
    <Toolbar variant="docked" color="vibrant" v-bind="{ 'aria-label': 'Review changes' }">
      <ToolbarButton as-child><Button variant="text">Previous</Button></ToolbarButton>
      <ToolbarButton as-child><Button variant="filled">Next</Button></ToolbarButton>
    </Toolbar>
  </div>
</template>
