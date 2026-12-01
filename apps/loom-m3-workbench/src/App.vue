<script setup lang="ts">
import { onMounted, onUnmounted, ref, watchEffect } from 'vue'
import ActionsSection from './sections/ActionsSection.vue'
import CommunicationSection from './sections/CommunicationSection.vue'
import ContainmentSection from './sections/ContainmentSection.vue'
import NavigationSection from './sections/NavigationSection.vue'
import PickerSection from './sections/PickerSection.vue'
import SelectionSection from './sections/SelectionSection.vue'
import TokensSection from './sections/TokensSection.vue'

const themes = [
  { name: 'Light', value: 'light' },
  { name: 'Dark', value: 'dark' },
  { name: 'Light HC', value: 'light-hc' },
  { name: 'Dark HC', value: 'dark-hc' },
] as const

const typefaces = [
  { name: 'Roboto', family: 'Roboto, ui-sans-serif, system-ui, sans-serif' },
  { name: 'System UI', family: 'system-ui, sans-serif' },
  { name: 'Geist Sans', family: 'Geist, ui-sans-serif, system-ui, sans-serif' },
] as const

const sections = [
  { id: 'actions', name: 'Actions' },
  { id: 'containment', name: 'Containment' },
  { id: 'navigation', name: 'Navigation' },
  { id: 'selection', name: 'Selection' },
  { id: 'pickers', name: 'Pickers' },
  { id: 'communication', name: 'Communication' },
  { id: 'color', name: 'Color' },
  { id: 'typography', name: 'Typography' },
  { id: 'shape', name: 'Shape scale' },
  { id: 'shape-library', name: 'Shape library' },
  { id: 'elevation', name: 'Elevation' },
  { id: 'motion', name: 'Motion' },
  { id: 'states', name: 'State layers' },
] as const

const theme = ref<(typeof themes)[number]['value']>('light')
const font = ref<(typeof typefaces)[number]['family']>(typefaces[0].family)
const currentSection = ref(window.location.hash.slice(1) || 'actions')

watchEffect(() => {
  const root = document.documentElement
  root.classList.remove(...themes.map(({ value }) => value))
  root.classList.add(theme.value)
})

watchEffect(() => {
  const { style } = document.documentElement
  style.setProperty('--md-ref-typeface-brand', font.value)
  style.setProperty('--md-ref-typeface-plain', font.value)
})

function updateCurrentSection(): void {
  currentSection.value = window.location.hash.slice(1) || 'actions'
}

onMounted(() => window.addEventListener('hashchange', updateCurrentSection))
onUnmounted(() => window.removeEventListener('hashchange', updateCurrentSection))
</script>

<template>
  <header class="workbench-bar">
    <div class="workbench-name">
      <span class="workbench-mark" aria-hidden="true"></span>
      <span class="m3-title-large">Loom M3 Expressive</span>
    </div>

    <div class="workbench-controls">
      <div class="theme-switch" role="group" aria-label="Theme mode">
        <button
          v-for="option in themes"
          :key="option.value"
          type="button"
          class="m3-label-large m3-focus-ring"
          :aria-pressed="theme === option.value"
          @click="theme = option.value"
        >
          {{ option.name }}
        </button>
      </div>

      <label class="typeface-control m3-label-large">
        <span>Typeface</span>
        <select v-model="font" class="m3-focus-ring">
          <option v-for="option in typefaces" :key="option.name" :value="option.family">
            {{ option.name }}
          </option>
        </select>
      </label>
    </div>
  </header>

  <div class="workbench-layout">
    <nav class="workbench-nav" aria-label="Workbench sections">
      <a
        v-for="section in sections"
        :key="section.id"
        :href="`#${section.id}`"
        :aria-current="section.id === currentSection ? 'location' : undefined"
        class="m3-label-large m3-focus-ring"
      >
        {{ section.name }}
      </a>
    </nav>

    <main class="workbench-main">
      <ActionsSection />
      <ContainmentSection />
      <NavigationSection />
      <SelectionSection />
      <PickerSection />
      <CommunicationSection />
      <TokensSection />
    </main>
  </div>
</template>

<style scoped>
.workbench-bar {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  min-height: 76px;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 12px clamp(20px, 4vw, 52px);
  background: var(--md-sys-color-surface-container-lowest);
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
}

.workbench-name,
.workbench-controls,
.typeface-control {
  display: flex;
  align-items: center;
}

.workbench-name {
  gap: 12px;
  white-space: nowrap;
}

.workbench-mark {
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: 50% 50% 8px 50%;
  background: var(--md-sys-color-primary);
}

.workbench-controls {
  flex-wrap: wrap;
  gap: 8px 24px;
}

.theme-switch {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: var(--md-sys-shape-corner-full);
  background: var(--md-sys-color-surface-container);
}

.theme-switch button {
  min-height: 38px;
  padding: 0 13px;
  border-radius: var(--md-sys-shape-corner-full);
  white-space: nowrap;
  cursor: pointer;
}

.theme-switch button:hover,
.workbench-nav a:hover {
  background: var(--md-sys-color-surface-container-high);
}

.theme-switch button[aria-pressed='true'] {
  color: var(--md-sys-color-on-primary);
  background: var(--md-sys-color-primary);
}

.typeface-control {
  gap: 8px;
}

.typeface-control select {
  min-height: 44px;
  padding: 0 26px 0 12px;
  border: 1px solid var(--md-sys-color-outline);
  border-radius: var(--md-sys-shape-corner-medium);
  background: var(--md-sys-color-surface-container-lowest);
  cursor: pointer;
}

.workbench-layout {
  display: grid;
  grid-template-columns: 168px minmax(0, 1120px);
  max-width: 1440px;
  min-height: calc(100dvh - 76px);
  margin: 0 auto;
  gap: clamp(20px, 4vw, 64px);
  padding: 30px clamp(20px, 4vw, 52px) 80px;
}

.workbench-nav {
  position: sticky;
  top: 106px;
  display: grid;
  align-self: start;
  gap: 4px;
}

.workbench-nav a {
  display: flex;
  min-height: 48px;
  align-items: center;
  padding: 0 17px;
  border-radius: var(--md-sys-shape-corner-full);
  white-space: nowrap;
  color: var(--md-sys-color-on-surface-variant);
}

.workbench-nav a[aria-current='location'] {
  color: var(--md-sys-color-on-secondary-container);
  background: var(--md-sys-color-secondary-container);
}

.workbench-main {
  min-width: 0;
}

@media (max-width: 940px) {
  .workbench-bar {
    position: static;
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .workbench-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
    padding-top: 12px;
  }

  .workbench-nav {
    position: static;
    display: flex;
    flex-wrap: wrap;
  }
}

@media (max-width: 520px) {
  .workbench-nav {
    gap: 2px;
  }

  .workbench-nav a {
    min-height: 44px;
    padding: 0 10px;
  }
}
</style>
