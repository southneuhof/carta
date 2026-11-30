<script setup lang="ts">
import CarouselDemo from '../demos/carousel.vue'
import AccordionDemo from '../demos/accordion.vue'
import CardDemo from '../demos/card.vue'
import DialogDemo from '../demos/dialog.vue'
import ListItemDemo from '../demos/list-item.vue'
import PopoverDemo from '../demos/popover.vue'
import SheetDemo from '../demos/sheet.vue'
import SkeletonDemo from '../demos/skeleton.vue'
import TooltipDemo from '../demos/tooltip.vue'
</script>

<template>
  <section id="containment" aria-labelledby="containment-title" class="grid gap-5 pb-12">
    <h2 id="containment-title" class="m3-headline-large-emphasized mb-1">Containment</h2>

    <section class="component-panel" aria-labelledby="cards-title">
      <h3 id="cards-title" class="m3-title-large-emphasized">Cards</h3>
      <CardDemo />
    </section>

    <div class="grid gap-5 lg:grid-cols-2">
      <section class="component-panel" aria-labelledby="list-items-title">
        <h3 id="list-items-title" class="m3-title-large-emphasized">List items and dividers</h3>
        <ListItemDemo />
      </section>

      <section class="component-panel" aria-labelledby="skeleton-title">
        <h3 id="skeleton-title" class="m3-title-large-emphasized">Skeletons</h3>
        <SkeletonDemo />
      </section>
    </div>

    <section class="component-panel" aria-labelledby="surfaces-title">
      <h3 id="surfaces-title" class="m3-title-large-emphasized">Dialogs and sheets</h3>
      <div class="flex flex-wrap items-center gap-3">
        <DialogDemo class="contents!" />
        <SheetDemo class="contents!" />
      </div>
    </section>

    <div class="grid gap-5 lg:grid-cols-2">
      <section class="component-panel" aria-labelledby="popover-tooltip-title">
        <h3 id="popover-tooltip-title" class="m3-title-large-emphasized">Popover and tooltips</h3>
        <div class="flex flex-wrap items-center gap-3">
          <PopoverDemo />
          <TooltipDemo class="contents!" />
        </div>
      </section>

      <section class="component-panel" aria-labelledby="accordion-title">
        <h3 id="accordion-title" class="m3-title-large-emphasized">Accordion</h3>
        <AccordionDemo />
      </section>
    </div>
    <section class="component-panel" aria-labelledby="carousel-title">
      <h3 id="carousel-title" class="m3-title-large-emphasized">Carousels</h3>
      <CarouselDemo />
    </section>
  </section>
</template>
