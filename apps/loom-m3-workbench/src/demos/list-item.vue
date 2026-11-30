<script setup lang="ts">
import { Badge } from '@southneuhof/loom-m3-vue/components/badge/index'
import { Divider } from '@southneuhof/loom-m3-vue/components/divider/index'
import { ListItem } from '@southneuhof/loom-m3-vue/components/list-item/index'
import { ref } from 'vue'

const notification = ref('Mentions')
const preferences = [
  { label: 'All updates', detail: 'Every update in projects you follow' },
  { label: 'Mentions', detail: 'Messages that mention you' },
  { label: 'Paused', detail: 'Silence project notifications' },
]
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
  <div role="group" aria-label="Project notifications">
    <ListItem
      v-for="{ label, detail } in preferences"
      :key="label"
      as="button"
      variant="segmented"
      :lines="2"
      :selected="notification === label"
      :aria-pressed="notification === label"
      @click="notification = label"
    >
      {{ label }}
      <template #supporting>{{ detail }}</template>
      <template v-if="notification === label" #trailing>
        <svg viewBox="0 0 24 24" fill="currentColor" class="size-5" aria-hidden="true"><path d="m9 16.2-4.2-4.2-1.4 1.4L9 19 21 7l-1.4-1.4z" /></svg>
      </template>
    </ListItem>
  </div>
</template>
