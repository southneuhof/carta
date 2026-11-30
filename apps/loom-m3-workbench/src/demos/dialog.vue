<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3-vue/components/button/index'
import {
  Dialog, DialogClose, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@southneuhof/loom-m3-vue/components/dialog/index'

const dialogVariants = ['basic', 'fullscreen'] as const
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <Dialog v-for="variant in dialogVariants" :key="variant">
      <DialogTrigger as-child>
        <Button variant="tonal" class="capitalize">{{ variant }} dialog</Button>
      </DialogTrigger>
      <DialogContent :variant="variant" show-close :class="variant === 'fullscreen' && 'gap-4 p-6'">
        <DialogHeader>
          <DialogTitle>{{ variant === 'basic' ? 'Review changes' : 'Project settings' }}</DialogTitle>
          <DialogDescription>
            {{ variant === 'basic' ? 'Your draft has changes ready for review.' : 'Manage settings for this project.' }}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose as-child><Button>Done</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
