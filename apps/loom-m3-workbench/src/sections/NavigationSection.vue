<script setup lang="ts">
import SearchViewDemo from '../demos/search-view.vue'
import AppBarDemo from '../demos/app-bar.vue'
import { ref } from 'vue'
import ContextMenuDemo from '../demos/context-menu.vue'
import MenuDemo from '../demos/menu.vue'
import NavigationBarDemo from '../demos/navigation-bar.vue'
import NavigationRailDemo from '../demos/navigation-rail.vue'
import SearchBarDemo from '../demos/search-bar.vue'
import TabsDemo from '../demos/tabs.vue'
import ToolbarDemo from '../demos/toolbar.vue'

const menuAction = ref('')
const destination = ref('Overview')
</script>

<template>
  <section id="navigation" aria-labelledby="navigation-title" class="grid gap-5 pb-12">
    <h2 id="navigation-title" class="m3-headline-large-emphasized mb-1">Navigation</h2>

    <section class="component-panel" aria-labelledby="tabs-title">
      <h3 id="tabs-title" class="m3-title-large-emphasized">Tabs</h3>
      <TabsDemo />
    </section>

    <section class="component-panel" aria-labelledby="menus-title">
      <h3 id="menus-title" class="m3-title-large-emphasized">Menus</h3>
      <MenuDemo v-model="menuAction" hide-output />
      <ContextMenuDemo v-model="menuAction" hide-output />
      <output v-if="menuAction" class="m3-body-medium text-on-surface-variant">Selected {{ menuAction }}</output>
    </section>
    <section class="component-panel" aria-labelledby="toolbar-title">
      <h3 id="toolbar-title" class="m3-title-large-emphasized">Toolbars</h3>
      <ToolbarDemo />
    </section>

    <section class="component-panel" aria-labelledby="navigation-rail-title">
      <h3 id="navigation-rail-title" class="m3-title-large-emphasized">Navigation rail</h3>
      <NavigationRailDemo v-model="destination" />
    </section>

    <section class="component-panel" aria-labelledby="navigation-bar-title">
      <h3 id="navigation-bar-title" class="m3-title-large-emphasized">Navigation bar</h3>
      <NavigationBarDemo v-model="destination" />
    </section>

    <section class="component-panel" aria-labelledby="search-bar-title">
      <h3 id="search-bar-title" class="m3-title-large-emphasized">Search bar</h3>
      <SearchBarDemo />
    </section>
    <section class="component-panel" aria-labelledby="app-bar-title">
      <h3 id="app-bar-title" class="m3-title-large-emphasized">App bars</h3>
      <AppBarDemo />
    </section>
    <section class="component-panel" aria-labelledby="search-view-title">
      <h3 id="search-view-title" class="m3-title-large-emphasized">Search views</h3>
      <SearchViewDemo />
    </section>
  </section>
</template>
