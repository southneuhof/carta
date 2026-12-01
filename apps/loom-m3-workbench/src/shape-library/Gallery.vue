<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef } from 'vue'
import { materialShapePath, materialShapeViewBox } from '@southneuhof/loom-m3-core/shapes'
import { bindShapePreview, initialPair, shapeSamples } from './preview'
import './gallery.css'

const samples = shapeSamples()
const element = useTemplateRef('gallery')
let cleanup: ReturnType<typeof bindShapePreview>

onMounted(() => {
  if (element.value) cleanup = bindShapePreview(element.value)
})
onUnmounted(() => cleanup?.())
</script>

<template>
  <div ref="gallery" class="m3-shape-library">
    <div data-shape-preview>
      <div data-shape-stage>
        <svg :viewBox="materialShapeViewBox" data-shape-morph aria-hidden="true" fill="currentColor">
          <path :d="materialShapePath(initialPair.from)" />
        </svg>
      </div>
      <fieldset data-shape-controls disabled>
        <label>From
          <select name="from">
            <option v-for="shape in samples" :key="shape.name" :value="shape.name" :selected="shape.name === initialPair.from">{{ shape.label }}</option>
          </select>
        </label>
        <label>To
          <select name="to">
            <option v-for="shape in samples" :key="shape.name" :value="shape.name" :selected="shape.name === initialPair.to">{{ shape.label }}</option>
          </select>
        </label>
        <div data-shape-scrubber>
          <label>Morph progress <input name="progress" type="range" min="0" max="100" value="0"></label>
          <span data-shape-progress aria-hidden="true">0%</span>
        </div>
        <button type="button" data-shape-play class="m3-state-layer">Play morph</button>
      </fieldset>
    </div>
    <ul data-shape-catalog aria-label="Material shapes">
      <li v-for="shape in samples" :key="shape.name" :data-shape-name="shape.name">
        <svg :viewBox="materialShapeViewBox" aria-hidden="true" fill="currentColor"><path :d="shape.path" /></svg>
        <span>{{ shape.label }}</span>
      </li>
    </ul>
  </div>
</template>
