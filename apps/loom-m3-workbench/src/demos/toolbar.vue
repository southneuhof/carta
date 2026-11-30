<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3-vue/components/button/index'
import { Fab } from '@southneuhof/loom-m3-vue/components/fab/index'
import { Toolbar, ToolbarButton } from '@southneuhof/loom-m3-vue/components/toolbar/index'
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
    <Toolbar color="vibrant" aria-label="Manage files">
      <ToolbarButton as-child><Button variant="text">Sort</Button></ToolbarButton>
      <ToolbarButton as-child><Button variant="text">Filter</Button></ToolbarButton>
      <template #action>
        <Fab size="sm" color="solid-primary" ariaLabel="Create file">
          <template #icon>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z" /></svg>
          </template>
        </Fab>
      </template>
    </Toolbar>
  </div>
</template>
