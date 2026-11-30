<script setup lang="ts">
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@southneuhof/loom-m3-vue/components/accordion/index'
</script>

<template>
  <Accordion default-value="notifications">
    <AccordionItem value="notifications">
      <AccordionTrigger>Notifications</AccordionTrigger>
      <AccordionContent>Project members receive a weekly email summary.</AccordionContent>
    </AccordionItem>
    <AccordionItem value="access">
      <AccordionTrigger>Project access</AccordionTrigger>
      <AccordionContent>Only project members can view files and comments.</AccordionContent>
    </AccordionItem>
  </Accordion>
</template>
