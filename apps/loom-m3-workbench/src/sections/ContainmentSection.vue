<script setup lang="ts">
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger, Badge, Button, Card,
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
  Divider, ListItem, Popover, PopoverClose, PopoverContent, PopoverTrigger,
  Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
  Skeleton, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@southneuhof/loom-m3'

const cardVariants = ['elevated', 'filled', 'outlined'] as const
const dialogVariants = ['basic', 'fullscreen'] as const
const sheetSides = ['left', 'right', 'bottom'] as const
</script>

<template>
  <section id="containment" aria-labelledby="containment-title" class="grid gap-5 pb-12">
    <h2 id="containment-title" class="m3-headline-large-emphasized mb-1">Containment</h2>

    <section class="component-panel" aria-labelledby="cards-title">
      <h3 id="cards-title" class="m3-title-large-emphasized">Cards</h3>
      <div class="grid gap-4 sm:grid-cols-3">
        <Card v-for="variant in cardVariants" :key="variant" :variant="variant" as="article" class="min-h-28 justify-between gap-4 p-4">
          <template #header>
            <h4 class="m3-title-medium capitalize">{{ variant }}</h4>
          </template>
          <template #footer>
            <p class="m3-body-medium text-on-surface-variant">Project notes</p>
          </template>
        </Card>
      </div>
    </section>

    <div class="grid gap-5 lg:grid-cols-2">
      <section class="component-panel" aria-labelledby="list-items-title">
        <h3 id="list-items-title" class="m3-title-large-emphasized">List items and dividers</h3>
        <ul class="overflow-hidden rounded-m3-md border border-outline-variant">
          <ListItem as="li">
            Inbox
            <template #trailing><Badge :count="8" aria-label="8 unread" /></template>
          </ListItem>
          <li role="presentation"><Divider /></li>
          <ListItem as="li" :lines="2" selected>
            Project updates
            <template #supporting>Weekly project summary</template>
            <template #trailing><Badge :count="1000" /></template>
          </ListItem>
          <li role="presentation"><Divider /></li>
          <ListItem as="li" :lines="3">
            Release notes
            <template #overline>Engineering</template>
            <template #supporting>Version 1.4 is ready</template>
            <template #trailing><Badge dot aria-label="Unread" /></template>
          </ListItem>
        </ul>
      </section>

      <section class="component-panel" aria-labelledby="skeleton-title">
        <h3 id="skeleton-title" class="m3-title-large-emphasized">Skeletons</h3>
        <div class="flex min-h-24 items-center gap-4 rounded-m3-md border border-outline-variant p-4">
          <Skeleton shape="full" class="size-12 shrink-0" />
          <Divider orientation="vertical" />
          <div class="grid w-full gap-3">
            <Skeleton shape="sm" class="h-5 w-3/5" />
            <Skeleton shape="xs" class="h-3 w-full" />
            <Skeleton shape="xs" class="h-3 w-4/5" />
          </div>
        </div>
      </section>
    </div>

    <section class="component-panel" aria-labelledby="surfaces-title">
      <h3 id="surfaces-title" class="m3-title-large-emphasized">Dialogs and sheets</h3>
      <div class="flex flex-wrap items-center gap-3">
        <Dialog v-for="variant in dialogVariants" :key="variant">
          <DialogTrigger as-child>
            <Button variant="tonal" class="capitalize">{{ variant }} dialog</Button>
          </DialogTrigger>
          <DialogContent :variant="variant" show-close :class="variant === 'fullscreen' && 'gap-4 p-6'">
            <DialogHeader class="pe-12">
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
    </section>

    <div class="grid gap-5 lg:grid-cols-2">
      <section class="component-panel" aria-labelledby="popover-tooltip-title">
        <h3 id="popover-tooltip-title" class="m3-title-large-emphasized">Popover and tooltips</h3>
        <div class="flex flex-wrap items-center gap-3">
          <Popover>
            <PopoverTrigger as-child><Button variant="tonal">Project details</Button></PopoverTrigger>
            <PopoverContent align="start" class="grid w-64 gap-3 m3-body-medium" aria-label="Project details">
              <p>Project Atlas</p>
              <p class="text-on-surface-variant">Access is limited to project members.</p>
              <PopoverClose as-child><Button variant="text" class="justify-self-start">Close</Button></PopoverClose>
            </PopoverContent>
          </Popover>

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
      </section>

      <section class="component-panel" aria-labelledby="accordion-title">
        <h3 id="accordion-title" class="m3-title-large-emphasized">Accordion</h3>
        <Accordion>
          <AccordionItem value="notifications">
            <AccordionTrigger>Notifications</AccordionTrigger>
            <AccordionContent>Project members receive a weekly email summary.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="access">
            <AccordionTrigger>Project access</AccordionTrigger>
            <AccordionContent>Only project members can view files and comments.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>
    </div>
  </section>
</template>
