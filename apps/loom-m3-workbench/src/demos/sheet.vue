<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3-vue/components/button/index'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@southneuhof/loom-m3-vue/components/sheet/index'

const sheetSides = ['left', 'right', 'bottom'] as const
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <Sheet v-for="side in sheetSides" :key="side">
      <SheetTrigger as-child>
        <Button variant="outlined" class="capitalize">{{ side }} sheet</Button>
      </SheetTrigger>
      <SheetContent :side="side">
        <SheetHeader class="pe-16">
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Choose which items appear in the list.</SheetDescription>
        </SheetHeader>
        <div class="flex flex-col gap-3 overflow-auto px-6 py-4 m3-body-medium">
          <label class="flex items-center gap-3"><input type="checkbox" checked class="accent-primary" /> Open items</label>
          <label class="flex items-center gap-3"><input type="checkbox" class="accent-primary" /> Completed items</label>
        </div>
        <SheetFooter>
          <SheetClose as-child><Button>Done</Button></SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  </div>
</template>
