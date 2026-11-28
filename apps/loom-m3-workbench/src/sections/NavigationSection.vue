<script setup lang="ts">
import {
  Button, ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger,
  Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuItem, MenuLabel, MenuSeparator, MenuSub, MenuSubContent, MenuSubTrigger,
  MenuTrigger, NavigationBar, NavigationBarItem, NavigationRail, NavigationRailItem, SearchBar,
  Tabs, TabsContent, TabsList, TabsTrigger, Toolbar,
} from '@southneuhof/loom-m3'
import { ToolbarButton } from 'reka-ui'
import { ref } from 'vue'

const destinations = [
  { name: 'Overview', detail: 'Activity for this project appears here.', icon: 'M4 4h7v7H4zm9 0h7v7h-7zm-9 9h7v7H4zm9 0h7v7h-7z' },
  { name: 'Files', detail: 'Project files are available to all members.', icon: 'M4 5h6l2 2h8v12H4z' },
  { name: 'Members', detail: 'Manage who can access the project.', icon: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6m0 2c-4 0-7 2-7 4v2h14v-2c0-2-3-4-7-4' },
]
const periods = [
  { name: 'Week', detail: 'Activity for the last seven days.' },
  { name: 'Month', detail: 'Activity for the last thirty days.' },
]
const showGrid = ref(true)
const menuAction = ref('')
const railExpanded = ref(false)
const destination = ref('Overview')
const search = ref('')
const submittedSearch = ref('')
</script>

<template>
  <section id="navigation" aria-labelledby="navigation-title" class="grid gap-5 pb-12">
    <h2 id="navigation-title" class="m3-headline-large-emphasized mb-1">Navigation</h2>

    <section class="component-panel" aria-labelledby="tabs-title">
      <h3 id="tabs-title" class="m3-title-large-emphasized">Tabs</h3>
      <div class="grid gap-6 lg:grid-cols-2">
        <div>
          <h4 class="m3-title-medium mb-3">Primary</h4>
          <Tabs default-value="Overview" class="overflow-hidden rounded-m3-md border border-outline-variant">
            <TabsList aria-label="Project">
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

        <div>
          <h4 class="m3-title-medium mb-3">Secondary</h4>
          <Tabs variant="secondary" default-value="Week" class="overflow-hidden rounded-m3-md border border-outline-variant">
            <TabsList aria-label="Activity period">
              <TabsTrigger v-for="period in periods" :key="period.name" :value="period.name">{{ period.name }}</TabsTrigger>
            </TabsList>
            <TabsContent v-for="period in periods" :key="period.name" :value="period.name" class="p-4 m3-body-medium">
              {{ period.detail }}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </section>

    <section class="component-panel" aria-labelledby="menus-title">
      <h3 id="menus-title" class="m3-title-large-emphasized">Menus</h3>
      <div class="flex flex-wrap items-center gap-3">
        <Menu>
          <MenuTrigger as-child><Button variant="tonal">Standard menu</Button></MenuTrigger>
          <MenuContent align="start" :side-offset="4">
            <MenuLabel>File</MenuLabel>
            <MenuItem @select="menuAction = 'Rename'">Rename</MenuItem>
            <MenuSub>
              <MenuSubTrigger>Export as</MenuSubTrigger>
              <MenuSubContent>
                <MenuItem @select="menuAction = 'Export as PDF'">PDF</MenuItem>
                <MenuItem @select="menuAction = 'Export as CSV'">CSV</MenuItem>
              </MenuSubContent>
            </MenuSub>
            <MenuSeparator />
            <MenuCheckboxItem v-model="showGrid">Show grid</MenuCheckboxItem>
          </MenuContent>
        </Menu>

        <Menu>
          <MenuTrigger as-child><Button variant="outlined">Grouped menu</Button></MenuTrigger>
          <MenuContent layout="grouped" align="start" :side-offset="4">
            <MenuGroup>
              <MenuItem @select="menuAction = 'Rename'">Rename</MenuItem>
              <MenuItem @select="menuAction = 'Duplicate'">Duplicate</MenuItem>
            </MenuGroup>
            <MenuGroup>
              <MenuItem @select="menuAction = 'Move to folder'">Move to folder</MenuItem>
              <MenuItem @select="menuAction = 'Archive'">Archive</MenuItem>
            </MenuGroup>
          </MenuContent>
        </Menu>

        <Menu>
          <MenuTrigger as-child><Button variant="outlined">Vibrant menu</Button></MenuTrigger>
          <MenuContent vibrant align="start" :side-offset="4">
            <MenuItem @select="menuAction = 'Share'">Share</MenuItem>
            <MenuItem @select="menuAction = 'Copy link'">Copy link</MenuItem>
          </MenuContent>
        </Menu>
      </div>

      <ContextMenu>
        <ContextMenuTrigger tabindex="0" class="rounded-m3-md border border-dashed border-outline p-6 m3-body-medium text-on-surface-variant m3-focus-ring">
          Right-click for file actions
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem @select="menuAction = 'Duplicate'">Duplicate</ContextMenuItem>
          <ContextMenuItem @select="menuAction = 'Move to folder'">Move to folder</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      <output v-if="menuAction" class="m3-body-medium text-on-surface-variant">Selected {{ menuAction }}</output>
    </section>
    <section class="component-panel" aria-labelledby="toolbar-title">
      <h3 id="toolbar-title" class="m3-title-large-emphasized">Toolbars</h3>
      <div class="grid justify-items-start gap-6">
        <Toolbar aria-label="Edit selection">
          <ToolbarButton as-child><Button variant="text">Cut</Button></ToolbarButton>
          <ToolbarButton as-child><Button variant="text">Copy</Button></ToolbarButton>
          <ToolbarButton as-child><Button variant="text">Paste</Button></ToolbarButton>
        </Toolbar>
        <Toolbar variant="docked" color="vibrant" aria-label="Review changes">
          <ToolbarButton as-child><Button variant="text">Previous</Button></ToolbarButton>
          <ToolbarButton as-child><Button variant="filled">Next</Button></ToolbarButton>
        </Toolbar>
      </div>
    </section>

    <section class="component-panel" aria-labelledby="navigation-rail-title">
      <h3 id="navigation-rail-title" class="m3-title-large-emphasized">Navigation rail</h3>
      <div class="flex flex-wrap items-start gap-4">
        <NavigationRail v-model:expanded="railExpanded" aria-label="Project rail" class="rounded-s-m3-md bg-surface-container-low">
          <template #header>
            <Button variant="text" :aria-expanded="railExpanded" @click="railExpanded = !railExpanded">
              {{ railExpanded ? 'Collapse' : 'Expand' }}
            </Button>
          </template>
          <NavigationRailItem v-for="item in destinations" :key="item.name" :active="destination === item.name" @click="destination = item.name">
            <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="item.icon" /></svg></template>
            {{ item.name }}
          </NavigationRailItem>
        </NavigationRail>
      </div>
    </section>

    <section class="component-panel" aria-labelledby="navigation-bar-title">
      <h3 id="navigation-bar-title" class="m3-title-large-emphasized">Navigation bar</h3>
      <NavigationBar aria-label="Project destinations">
        <NavigationBarItem v-for="item in destinations" :key="item.name" :active="destination === item.name" @click="destination = item.name">
          <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="item.icon" /></svg></template>
          {{ item.name }}
        </NavigationBarItem>
      </NavigationBar>
    </section>

    <section class="component-panel" aria-labelledby="search-bar-title">
      <h3 id="search-bar-title" class="m3-title-large-emphasized">Search bar</h3>
      <SearchBar
        v-model="search"
        aria-label="Search project files"
        placeholder="Search project files"
        class="max-w-120"
        @submit="submittedSearch = $event"
        @clear="submittedSearch = ''"
      />
      <output v-if="submittedSearch" class="m3-body-medium">Search for “{{ submittedSearch }}”</output>
    </section>
  </section>
</template>
