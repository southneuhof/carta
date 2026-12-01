<script setup lang="ts">
import ShapeGallery from '../shape-library/Gallery.vue'
import { reactive, ref } from 'vue'

const colorGroups = [
  { title: 'Accent and error', roles: ['primary', 'secondary', 'tertiary', 'error'] },
  { title: 'Semantic extension', roles: ['info', 'success', 'warning'] },
]

const fixedRoles = ['primary', 'secondary', 'tertiary']

const surfaceRoles = [
  'surface-container-lowest',
  'surface-container-low',
  'surface-container',
  'surface-container-high',
  'surface-container-highest',
]

const supportingRoles = ['surface-tint', 'shadow', 'scrim']

const typeRoles = [
  { name: 'Display large', sample: 'Aa', standard: 'm3-display-large', emphasized: 'm3-display-large-emphasized' },
  { name: 'Display medium', sample: 'Aa', standard: 'm3-display-medium', emphasized: 'm3-display-medium-emphasized' },
  { name: 'Display small', sample: 'Aa', standard: 'm3-display-small', emphasized: 'm3-display-small-emphasized' },
  { name: 'Headline large', sample: 'Color roles', standard: 'm3-headline-large', emphasized: 'm3-headline-large-emphasized' },
  { name: 'Headline medium', sample: 'Color roles', standard: 'm3-headline-medium', emphasized: 'm3-headline-medium-emphasized' },
  { name: 'Headline small', sample: 'Color roles', standard: 'm3-headline-small', emphasized: 'm3-headline-small-emphasized' },
  { name: 'Title large', sample: 'Tonal palette', standard: 'm3-title-large', emphasized: 'm3-title-large-emphasized' },
  { name: 'Title medium', sample: 'Tonal palette', standard: 'm3-title-medium', emphasized: 'm3-title-medium-emphasized' },
  { name: 'Title small', sample: 'Tonal palette', standard: 'm3-title-small', emphasized: 'm3-title-small-emphasized' },
  { name: 'Body large', sample: 'Text on a surface.', standard: 'm3-body-large', emphasized: 'm3-body-large-emphasized' },
  { name: 'Body medium', sample: 'Text on a surface.', standard: 'm3-body-medium', emphasized: 'm3-body-medium-emphasized' },
  { name: 'Body small', sample: 'Text on a surface.', standard: 'm3-body-small', emphasized: 'm3-body-small-emphasized' },
  { name: 'Label large', sample: 'Apply theme', standard: 'm3-label-large', emphasized: 'm3-label-large-emphasized' },
  { name: 'Label medium', sample: 'Apply theme', standard: 'm3-label-medium', emphasized: 'm3-label-medium-emphasized' },
  { name: 'Label small', sample: 'Apply theme', standard: 'm3-label-small', emphasized: 'm3-label-small-emphasized' },
]

const shapes = [
  { name: 'none', size: '0 px', style: 'rounded-m3-none' },
  { name: 'xs', size: '4 px', style: 'rounded-m3-xs' },
  { name: 'sm', size: '8 px', style: 'rounded-m3-sm' },
  { name: 'md', size: '12 px', style: 'rounded-m3-md' },
  { name: 'lg', size: '16 px', style: 'rounded-m3-lg' },
  { name: 'lg-increased', size: '20 px', style: 'rounded-m3-lg-increased' },
  { name: 'xl', size: '28 px', style: 'rounded-m3-xl' },
  { name: 'xl-increased', size: '32 px', style: 'rounded-m3-xl-increased' },
  { name: 'xxl', size: '48 px', style: 'rounded-m3-xxl' },
  { name: 'full', size: '9999 px', style: 'rounded-m3-full' },
]

const elevations = [
  'shadow-elevation-0',
  'shadow-elevation-1',
  'shadow-elevation-2',
  'shadow-elevation-3',
  'shadow-elevation-4',
  'shadow-elevation-5',
]

const springGroups = [
  {
    name: 'Spatial',
    kind: 'spatial',
    springs: [
      { key: 'fast-spatial', name: 'Fast', duration: '350 ms' },
      { key: 'default-spatial', name: 'Default', duration: '500 ms' },
      { key: 'slow-spatial', name: 'Slow', duration: '650 ms' },
    ],
  },
  {
    name: 'Effects',
    kind: 'effects',
    springs: [
      { key: 'fast-effects', name: 'Fast', duration: '150 ms' },
      { key: 'default-effects', name: 'Default', duration: '200 ms' },
      { key: 'slow-effects', name: 'Slow', duration: '300 ms' },
    ],
  },
]

const activeSprings = reactive(new Set<string>())
const showDragging = ref(false)
const targetSelected = ref(false)

function toggleSpring(key: string): void {
  if (activeSprings.has(key)) {
    activeSprings.delete(key)
  } else {
    activeSprings.add(key)
  }
}
</script>

<template>
  <header class="tokens-intro rounded-m3-xl-increased bg-primary-container text-on-primary-container">
    <h1>Design tokens</h1>
    <p class="m3-title-medium">Material 3 baseline and Expressive scales</p>
    <div class="palette-shapes" aria-hidden="true">
      <span class="bg-primary"></span>
      <span class="bg-secondary"></span>
      <span class="bg-tertiary"></span>
    </div>
  </header>

  <section id="color" class="token-section" aria-labelledby="color-title">
    <h2 id="color-title" class="m3-headline-large-emphasized">Color roles</h2>

    <div v-for="group in colorGroups" :key="group.title" class="token-group">
      <h3 class="m3-title-medium-emphasized">{{ group.title }}</h3>
      <div class="swatch-grid">
        <div v-for="role in group.roles" :key="role" class="swatch-pair rounded-m3-lg">
          <div
            v-for="fill in [role, `${role}-container`]"
            :key="fill"
            class="swatch-role"
            :style="{ backgroundColor: `var(--md-sys-color-${fill})`, color: `var(--md-sys-color-on-${fill})` }"
          >
            <span class="m3-title-medium-emphasized">{{ fill }}</span>
            <span class="m3-label-medium">on-{{ fill }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="token-group">
      <h3 class="m3-title-medium-emphasized">Fixed roles</h3>
      <div class="swatch-grid">
        <div v-for="role in fixedRoles" :key="role" class="swatch-pair rounded-m3-lg">
          <div
            v-for="(suffix, index) in ['fixed', 'fixed-dim']"
            :key="suffix"
            class="swatch-role"
            :style="{
              backgroundColor: `var(--md-sys-color-${role}-${suffix})`,
              color: `var(--md-sys-color-on-${role}-fixed${index === 1 ? '-variant' : ''})`,
            }"
          >
            <span class="m3-title-medium-emphasized">{{ role }}-{{ suffix }}</span>
            <span class="m3-label-medium">on-{{ role }}-fixed{{ index === 1 ? '-variant' : '' }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="token-group">
      <h3 class="m3-title-medium-emphasized">Surface hierarchy</h3>
      <div class="surface-grid rounded-m3-lg">
        <div
          v-for="role in surfaceRoles"
          :key="role"
          class="swatch-role"
          :style="{ backgroundColor: `var(--md-sys-color-${role})` }"
        >
          <span class="m3-label-medium">{{ role }}</span>
        </div>
      </div>
      <div class="swatch-grid">
        <div class="swatch-role rounded-m3-lg bg-background text-on-background">
          <span class="m3-title-medium">background</span>
          <span class="m3-label-medium">on-background</span>
        </div>
        <div class="swatch-role rounded-m3-lg bg-surface-variant text-on-surface-variant">
          <span class="m3-title-medium">surface-variant</span>
          <span class="m3-label-medium">on-surface-variant</span>
        </div>
        <div class="swatch-role rounded-m3-lg bg-surface-dim">
          <span class="m3-title-medium">surface-dim</span>
          <span class="m3-label-medium">on-surface</span>
        </div>
        <div class="swatch-role rounded-m3-lg bg-surface-bright">
          <span class="m3-title-medium">surface-bright</span>
          <span class="m3-label-medium">on-surface</span>
        </div>
      </div>
    </div>

    <div class="token-group">
      <h3 class="m3-title-medium-emphasized">Outline and inverse</h3>
      <div class="swatch-grid">
        <div class="swatch-role outline-swatch rounded-m3-lg border-outline">
          <span class="m3-title-medium">outline</span>
        </div>
        <div class="swatch-role outline-swatch rounded-m3-lg border-outline-variant">
          <span class="m3-title-medium">outline-variant</span>
        </div>
        <div class="swatch-role rounded-m3-lg bg-inverse-surface text-inverse-on-surface">
          <span class="m3-title-medium">inverse-surface</span>
          <span class="m3-label-medium">inverse-on-surface</span>
        </div>
        <div class="swatch-role rounded-m3-lg bg-inverse-primary">
          <span class="inverse-primary-label m3-title-medium bg-inverse-surface text-inverse-on-surface">inverse-primary</span>
        </div>
      </div>
      <div class="supporting-roles">
        <div v-for="role in supportingRoles" :key="role" class="supporting-role m3-label-large">
          <span :style="{ backgroundColor: `var(--md-sys-color-${role})` }"></span>
          {{ role }}
        </div>
      </div>
    </div>
  </section>

  <section id="typography" class="token-section" aria-labelledby="type-title">
    <h2 id="type-title" class="m3-headline-large-emphasized">Typography scale</h2>
    <table class="type-table">
      <thead class="m3-label-large">
        <tr>
          <th scope="col">Role</th>
          <th scope="col">Standard</th>
          <th scope="col">Emphasized</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="role in typeRoles" :key="role.name">
          <th scope="row" class="m3-label-medium">{{ role.name }}</th>
          <td :class="role.standard">{{ role.sample }}</td>
          <td :class="role.emphasized">{{ role.sample }}</td>
        </tr>
      </tbody>
    </table>
  </section>

  <section id="shape" class="token-section" aria-labelledby="shape-title">
    <h2 id="shape-title" class="m3-headline-large-emphasized">Shape scale</h2>
    <div class="shape-grid">
      <figure v-for="shape in shapes" :key="shape.name">
        <div class="shape-sample bg-tertiary-container" :class="shape.style"></div>
        <figcaption class="m3-label-large">
          {{ shape.name }}
          <span class="m3-label-medium text-on-surface-variant">{{ shape.size }}</span>
        </figcaption>
      </figure>
    </div>
  </section>

  <section id="shape-library" class="token-section" aria-labelledby="shape-library-title">
    <h2 id="shape-library-title" class="m3-headline-large-emphasized">Shape library</h2>
    <ShapeGallery />
  </section>

  <section id="elevation" class="token-section" aria-labelledby="elevation-title">
    <h2 id="elevation-title" class="m3-headline-large-emphasized">Elevation levels</h2>
    <div class="elevation-grid rounded-m3-xl bg-surface-container">
      <div
        v-for="(elevation, level) in elevations"
        :key="elevation"
        class="elevation-sample rounded-m3-lg bg-surface-container-low m3-label-large"
        :class="elevation"
      >
        Level {{ level }}
      </div>
    </div>
  </section>

  <section id="motion" class="token-section" aria-labelledby="motion-title">
    <h2 id="motion-title" class="m3-headline-large-emphasized">Motion physics</h2>
    <div class="motion-grid">
      <div v-for="group in springGroups" :key="group.kind" class="motion-group rounded-m3-xl bg-surface-container-low">
        <h3 class="m3-title-medium-emphasized">{{ group.name }}</h3>
        <div v-for="spring in group.springs" :key="spring.key" class="motion-row">
          <button
            type="button"
            class="m3-label-large m3-state-layer m3-focus-ring"
            :aria-label="`${group.name} ${spring.name}`"
            :aria-pressed="activeSprings.has(spring.key)"
            @click="toggleSpring(spring.key)"
          >
            {{ spring.name }}
          </button>
          <div class="motion-track" aria-hidden="true">
            <span
              class="motion-bar"
              :class="{ 'motion-bar-extended': activeSprings.has(spring.key) }"
              :style="{
                transitionTimingFunction: `var(--md-sys-motion-spring-${spring.key})`,
                transitionDuration: `var(--md-sys-motion-spring-${spring.key}-duration)`,
              }"
            ></span>
          </div>
          <span class="motion-duration m3-label-medium">{{ spring.duration }}</span>
        </div>
      </div>
    </div>
  </section>

  <section id="states" class="token-section" aria-labelledby="states-title">
    <h2 id="states-title" class="m3-headline-large-emphasized">State layers and focus</h2>
    <div class="state-grid">
      <div class="state-sample rounded-m3-xl bg-surface-container-low">
        <h3 class="m3-title-medium-emphasized">Hover, focus, and press</h3>
        <button type="button" class="state-button m3-state-layer m3-focus-ring m3-label-large">
          Try the state layer
        </button>
      </div>
      <div class="state-sample rounded-m3-xl bg-surface-container-low">
        <h3 class="m3-title-medium-emphasized">Dragging and disabled</h3>
        <div class="state-controls">
          <button
            type="button"
            class="state-button m3-state-layer m3-focus-ring m3-label-large"
            :aria-pressed="showDragging"
            :data-dragging="showDragging"
            @click="showDragging = !showDragging"
          >
            Drag state
          </button>
          <button type="button" class="state-button m3-state-layer m3-label-large" disabled>
            Disabled
          </button>
        </div>
      </div>
      <div class="state-sample rounded-m3-xl bg-surface-container-low">
        <h3 class="m3-title-medium-emphasized">48 px touch target</h3>
        <div class="target-guide">
          <button
            type="button"
            class="target-button m3-touch-target m3-focus-ring"
            aria-label="Touch target preview"
            :aria-pressed="targetSelected"
            @click="targetSelected = !targetSelected"
          >
            <span aria-hidden="true"></span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.tokens-intro {
  position: relative;
  display: grid;
  min-height: 240px;
  align-content: center;
  gap: 10px;
  overflow: hidden;
  isolation: isolate;
  padding: clamp(24px, 5vw, 58px);
}

.tokens-intro h1 {
  font-family: var(--md-ref-typeface-brand);
  font-size: clamp(2.5rem, 5.4vw, 4.75rem);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.035em;
}

.palette-shapes {
  position: absolute;
  z-index: -1;
  inset: 0 0 0 auto;
  display: grid;
  width: 36%;
  min-width: 240px;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 8px;
  padding: 16px;
}

.palette-shapes span:first-child {
  grid-row: span 2;
  border-radius: 100% 100% 28px 100%;
}

.palette-shapes span:nth-child(2) {
  border-radius: 100% 100% 100% 8px;
}

.palette-shapes span:nth-child(3) {
  border-radius: 12px 100% 100% 100%;
}

.token-section {
  display: grid;
  gap: 20px;
  margin-top: 52px;
}

.token-group {
  display: grid;
  gap: 10px;
}

.token-group + .token-group {
  margin-top: 8px;
}

.swatch-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.swatch-pair,
.surface-grid {
  overflow: hidden;
}

.swatch-pair {
  display: grid;
  grid-template-rows: auto 1fr;
}

.swatch-role {
  display: flex;
  min-height: 76px;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-start;
  gap: 2px;
  padding: 12px 14px;
  overflow-wrap: anywhere;
}

.swatch-pair .swatch-role:first-child {
  min-height: 94px;
}

.surface-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.surface-grid .swatch-role {
  min-height: 96px;
}

.outline-swatch {
  border-width: 2px;
}

.inverse-primary-label {
  padding: 3px 8px;
  border-radius: var(--md-sys-shape-corner-extra-small);
}

.supporting-roles {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
}

.supporting-role {
  display: flex;
  align-items: center;
  gap: 8px;
}

.supporting-role span {
  width: 22px;
  height: 22px;
  border: 1px solid var(--md-sys-color-outline);
  border-radius: var(--md-sys-shape-corner-full);
}

.type-table {
  width: 100%;
  table-layout: fixed;
  text-align: left;
}

.type-table th,
.type-table td {
  padding: 10px clamp(4px, 1.2vw, 14px);
  border-bottom: 1px solid var(--md-sys-color-outline-variant);
  overflow-wrap: anywhere;
}

.type-table th:first-child {
  width: 22%;
}

.type-table thead {
  background: var(--md-sys-color-surface-container);
}

.type-table tbody th {
  color: var(--md-sys-color-on-surface-variant);
}

.shape-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 20px 12px;
}

.shape-sample {
  width: 100%;
  height: 100px;
}

.shape-grid figcaption {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  margin-top: 6px;
  overflow-wrap: anywhere;
}

.elevation-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  padding: clamp(16px, 3vw, 28px);
}

.elevation-sample {
  display: grid;
  min-height: 96px;
  place-items: center;
}

.motion-grid,
.state-grid {
  display: grid;
  gap: 12px;
}

.motion-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.state-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.motion-group,
.state-sample {
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 20px;
}

.motion-row {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr) 52px;
  align-items: center;
  gap: 8px;
}

.motion-row button,
.state-button {
  min-height: 44px;
  padding: 0 10px;
  border-radius: var(--md-sys-shape-corner-full);
  color: var(--md-sys-color-on-secondary-container);
  background: var(--md-sys-color-secondary-container);
  cursor: pointer;
}

.motion-track {
  display: flex;
  height: 12px;
  border-radius: var(--md-sys-shape-corner-full);
  background: var(--md-sys-color-surface-container-highest);
}

.motion-bar {
  width: 100%;
  border-radius: inherit;
  background: var(--md-sys-color-primary);
  transform: scaleX(0.16);
  transform-origin: left center;
  transition-property: transform;
}

.motion-bar-extended {
  transform: scaleX(0.78);
}

.motion-duration {
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--md-sys-color-on-surface-variant);
}

.state-sample {
  justify-items: start;
}

.state-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.state-button {
  padding: 0 14px;
}

.state-button:disabled {
  opacity: 0.6;
  cursor: default;
}

.target-guide {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  outline: 1px dashed var(--md-sys-color-outline);
  outline-offset: -1px;
  border-radius: var(--md-sys-shape-corner-small);
}

.target-button {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: var(--md-sys-shape-corner-small);
  color: var(--md-sys-color-on-primary-container);
  background: var(--md-sys-color-primary-container);
  cursor: pointer;
}

.target-button span {
  width: 8px;
  height: 8px;
  border: 1px solid currentcolor;
  border-radius: 50%;
}

.target-button[aria-pressed='true'] span {
  background: currentcolor;
}

@media (max-width: 680px) {
  .tokens-intro {
    min-height: 224px;
    align-content: start;
  }

  .palette-shapes {
    inset: auto 0 0 auto;
    width: 64%;
    height: 104px;
    min-width: 0;
    padding: 10px;
  }

  .swatch-grid,
  .elevation-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .surface-grid,
  .shape-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .motion-grid,
  .state-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .token-section {
    margin-top: 36px;
  }
}
</style>
