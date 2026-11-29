<script setup lang="ts">
import { Badge } from '@southneuhof/loom-m3/components/badge/index.ts'
import { Divider } from '@southneuhof/loom-m3/components/divider/index.ts'
import { ListItem } from '@southneuhof/loom-m3/components/list-item/index.ts'
</script>

<template>
  <ul class="overflow-hidden rounded-m3-md border border-outline-variant">
    <ListItem as="li">
      Inbox
      <template #trailing><Badge :count="8" v-bind="{ 'aria-label': '8 unread' }" /></template>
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
      <template #trailing><Badge dot v-bind="{ 'aria-label': 'Unread' }" /></template>
    </ListItem>
  </ul>
</template>
