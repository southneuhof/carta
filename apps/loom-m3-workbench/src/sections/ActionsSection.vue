<script setup lang="ts">
import { Button, IconButton, SplitButton, SplitButtonMenuItem } from '@southneuhof/loom-m3-vue'
import ButtonDemo from '../demos/button.vue'
import ButtonGroupDemo from '../demos/button-group.vue'
import FabDemo from '../demos/fab.vue'
import FabMenuDemo from '../demos/fab-menu.vue'
import IconButtonDemo from '../demos/icon-button.vue'
import SplitButtonDemo from '../demos/split-button.vue'
</script>

<template>
  <section id="actions" aria-labelledby="actions-title" class="pb-12">
    <h1 id="actions-title" class="m3-headline-large-emphasized mb-6">Actions</h1>

    <div class="grid gap-5">
      <section class="action-panel" aria-labelledby="error-tone-title">
        <h2 id="error-tone-title" class="m3-title-large-emphasized">Error tone</h2>
        <div class="flex flex-wrap items-center gap-4">
          <Button tone="error">Delete</Button>
          <Button variant="outlined" tone="error">Remove access</Button>
          <IconButton tone="error" aria-label="Delete item">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19q0 1 1 1h10q1 0 1-1V7H6zm3-9h2v7H9zm4 0h2v7h-2zM9 4h6l1 1h4v2H4V5h4z" /></svg>
          </IconButton>
          <SplitButton variant="tonal" tone="error" menu-aria-label="More removal options">
            Remove
            <template #menu><SplitButtonMenuItem>Remove all</SplitButtonMenuItem></template>
          </SplitButton>
        </div>
      </section>

      <section class="action-panel" aria-labelledby="button-title">
        <h2 id="button-title" class="m3-title-large-emphasized">Button</h2>
        <ButtonDemo />
      </section>

      <section class="action-panel" aria-labelledby="icon-button-title">
        <h2 id="icon-button-title" class="m3-title-large-emphasized">Icon button</h2>
        <IconButtonDemo />
      </section>

      <section class="action-panel" aria-labelledby="button-group-title">
        <h2 id="button-group-title" class="m3-title-large-emphasized">Button group</h2>
        <ButtonGroupDemo />
      </section>

      <section class="action-panel" aria-labelledby="split-button-title">
        <h2 id="split-button-title" class="m3-title-large-emphasized">Split button</h2>
        <SplitButtonDemo />
      </section>

      <section class="action-panel" aria-labelledby="fab-title">
        <h2 id="fab-title" class="m3-title-large-emphasized">Floating action buttons</h2>
        <FabDemo />
      </section>

      <section class="action-panel" aria-labelledby="fab-menu-title">
        <h2 id="fab-menu-title" class="m3-title-large-emphasized">FAB menu</h2>
        <FabMenuDemo />
      </section>
    </div>
  </section>
</template>

<style scoped>
.action-panel {
  display: grid;
  min-width: 0;
  gap: 24px;
  padding: clamp(12px, 3vw, 28px);
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-large);
  background: var(--md-sys-color-surface-container-lowest);
}
</style>
