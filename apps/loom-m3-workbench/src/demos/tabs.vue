<script setup lang="ts">
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@southneuhof/loom-m3-vue/components/tabs/index'

const destinations = [
  { name: 'Overview', detail: 'Activity for this project appears here.', icon: 'M4 4h7v7H4zm9 0h7v7h-7zm-9 9h7v7H4zm9 0h7v7h-7z' },
  { name: 'Files', detail: 'Project files are available to all members.', icon: 'M4 5h6l2 2h8v12H4z' },
  { name: 'Members', detail: 'Manage who can access the project.', icon: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6m0 2c-4 0-7 2-7 4v2h14v-2c0-2-3-4-7-4' },
]
const periods = [
  { name: 'Week', detail: 'Activity for the last seven days.' },
  { name: 'Month', detail: 'Activity for the last thirty days.' },
]
const activityTabs = [
  { name: 'All activity', detail: 'Recent changes across this project.' },
  { name: 'Assignments', detail: 'Tasks assigned to project members.' },
  { name: 'Approvals', detail: 'Changes that need a decision.' },
  { name: 'Release notes', detail: 'Changes included in recent releases.' },
  { name: 'Archived items', detail: 'Items moved out of the active project.' },
]
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-2">
    <div>
      <h4 class="m3-title-medium mb-3">Primary</h4>
      <Tabs default-value="Overview" class="overflow-hidden rounded-m3-md border border-outline-variant">
        <TabsList v-bind="{ 'aria-label': 'Project' }">
          <TabsTrigger v-for="tab in destinations" :key="tab.name" :value="tab.name">
            <template #icon>
              <svg viewBox="0 0 24 24" fill="currentColor"><path :d="tab.icon" /></svg>
            </template>
            {{ tab.name }}
          </TabsTrigger>
        </TabsList>
        <TabsContent v-for="tab in destinations" :key="tab.name" :value="tab.name" class="p-4 m3-body-medium">
          {{ tab.detail }}
        </TabsContent>
      </Tabs>
    </div>
    <div class="min-w-0 max-w-sm">
      <h4 class="m3-title-medium mb-3">Scrollable</h4>
      <Tabs variant="secondary" default-value="All activity" class="overflow-hidden rounded-m3-md border border-outline-variant">
        <TabsList scrollable aria-label="Project activity">
          <TabsTrigger v-for="tab in activityTabs" :key="tab.name" :value="tab.name">{{ tab.name }}</TabsTrigger>
        </TabsList>
        <TabsContent v-for="tab in activityTabs" :key="tab.name" :value="tab.name" class="p-4 m3-body-medium">
          {{ tab.detail }}
        </TabsContent>
      </Tabs>
    </div>

    <div>
      <h4 class="m3-title-medium mb-3">Secondary</h4>
      <Tabs variant="secondary" default-value="Week" class="overflow-hidden rounded-m3-md border border-outline-variant">
        <TabsList v-bind="{ 'aria-label': 'Activity period' }">
          <TabsTrigger v-for="period in periods" :key="period.name" :value="period.name">{{ period.name }}</TabsTrigger>
        </TabsList>
        <TabsContent v-for="period in periods" :key="period.name" :value="period.name" class="p-4 m3-body-medium">
          {{ period.detail }}
        </TabsContent>
      </Tabs>
    </div>
  </div>
</template>
