<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3/components/button/index.ts'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@southneuhof/loom-m3/components/tooltip/index.ts'
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <TooltipProvider :delay-duration="300">
      <Tooltip>
        <TooltipTrigger as-child><Button variant="text">Plain tooltip</Button></TooltipTrigger>
        <TooltipContent>Copy the project link</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger as-child><Button variant="text">Rich tooltip</Button></TooltipTrigger>
        <TooltipContent variant="rich">
          <template #title>Link access</template>
          Only project members can open this link.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  </div>
</template>
