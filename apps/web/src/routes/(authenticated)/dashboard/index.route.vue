<script setup lang="ts">
import { Icon } from '@southneuhof/loom'
import { Button, IconButton } from '@southneuhof/loom-m3-vue'
import { useDocumentVisibility, usePreferredReducedMotion, useRafFn, useResizeObserver } from '@vueuse/core'
import { onMounted, ref, shallowRef, useTemplateRef, watchEffect } from 'vue'
import { createSystemsArtwork } from './systems-artwork'

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const artwork = shallowRef<ReturnType<typeof createSystemsArtwork>>()
const paused = ref(false)
const motion = usePreferredReducedMotion()
const visibility = useDocumentVisibility()
let elapsed = 2000

function draw() {
  artwork.value?.draw(0.5 - 0.5 * Math.cos((2 * Math.PI * elapsed) / 10000))
}

function resize() {
  if (artwork.value?.resize()) draw()
}

const { pause, resume } = useRafFn(
  ({ delta }) => {
    elapsed = (elapsed + Math.min(delta, 100)) % 10000
    draw()
  },
  { fpsLimit: 30, immediate: false }
)

onMounted(() => {
  if (!canvas.value) return
  artwork.value = createSystemsArtwork(canvas.value)
  resize()
})
useResizeObserver(canvas, resize)
watchEffect(() => {
  if (artwork.value && !paused.value && motion.value !== 'reduce' && visibility.value === 'visible') resume()
  else pause()
})
</script>

<template>
  <section class="starter-dashboard relative isolate grid h-full min-h-0 w-full place-items-center overflow-hidden">
    <canvas ref="canvas" aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10 size-full" />
    <nav aria-label="Carta resources" class="resource-links absolute flex items-center">
      <a href="https://carta.southneuhof.tech/docs/" target="_blank" rel="noopener">Docs</a>
      <a href="https://github.com/southneuhof/carta" target="_blank" rel="noopener">GitHub</a>
    </nav>
    <header class="intro flex flex-col items-center text-center">
      <h1>Build a feature.</h1>
      <p>Tell your agent what to build.</p>
      <div class="actions flex flex-wrap items-center justify-center gap-3">
        <Button as="a" href="https://carta.southneuhof.tech/docs/demos/" v-bind="{ target: '_blank', rel: 'noopener' }" variant="outlined" size="md">Try demos</Button>
        <Button as="a" href="https://carta.southneuhof.tech/docs/build-a-module/" v-bind="{ target: '_blank', rel: 'noopener' }" variant="filled" size="md">Get started</Button>
      </div>
    </header>
    <IconButton v-if="artwork && motion !== 'reduce'" :ariaLabel="paused ? 'Play animation' : 'Pause animation'" class="absolute bottom-4 left-4" @click="paused = !paused">
      <Icon :name="paused ? 'play' : 'pause'" />
    </IconButton>
  </section>
</template>

<style scoped>
:global(.authenticated-shell main:has(> div > .starter-dashboard)) {
  padding: 0;
  overflow: hidden;
}

:global(.authenticated-shell main > div:has(> .starter-dashboard)) {
  flex: 1;
  height: 100%;
  min-height: 0;
}

@media (width < 1024px) {
  :global(.authenticated-shell main:has(> div > .starter-dashboard)) {
    height: 100%;
  }
}

.starter-dashboard {
  --md-sys-color-primary: #36103f;
  --md-sys-color-on-primary: #fff7f5;
  --md-sys-color-on-surface: #36103f;
  --md-sys-color-on-surface-variant: #36103f;
  --md-sys-color-outline-variant: color-mix(in srgb, #36103f 42%, transparent);
  color: #36103f;
  background: radial-gradient(ellipse 90% 100% at 50% 116%, #f5d5d2 98%, #522f4c 98.2%);
  container-type: size;
}

.resource-links {
  color: #fff7f5;
  top: clamp(20px, 4cqh, 60px);
  right: clamp(24px, 4.35cqw, 100px);
  gap: clamp(18px, 2.6cqw, 52px);
  font-size: 16px;
  font-weight: 520;
}

.resource-links a {
  display: flex;
  min-height: 44px;
  align-items: center;
}

.resource-links a:hover {
  text-decoration: underline;
}

.resource-links a:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 4px;
}

.intro {
  max-width: 88cqw;
}

h1 {
  font-size: min(9.5cqw, 15cqh, 205px);
  font-weight: 510;
  letter-spacing: -0.01em;
  line-height: 0.96;
  text-wrap: balance;
}

p {
  margin-top: clamp(18px, 3.8cqh, 54px);
  font-size: clamp(17px, 1.7cqw, 30px);
  font-weight: 440;
  line-height: 1.35;
  text-wrap: balance;
}

.actions {
  margin-top: clamp(22px, 3.4cqh, 46px);
}

@container (max-aspect-ratio: 1/1) {
  .resource-links {
    top: clamp(14px, 3cqh, 38px);
  }

  h1 {
    font-size: min(17.5cqw, 11cqh);
  }

  p {
    font-size: clamp(15px, 4.2cqw, 24px);
  }

  .actions {
    margin-top: clamp(18px, 3cqh, 38px);
  }
}

@container (max-width: 710px) or (max-height: 520px) {
  .resource-links {
    right: 5.5cqw;
    font-size: 14px;
  }
}

@container (orientation: landscape) and (max-height: 550px) {
  .resource-links {
    top: 2cqh;
  }

  h1 {
    font-size: min(9cqw, 14cqh);
  }

  p {
    margin-top: 3.5cqh;
    font-size: clamp(13px, 3.6cqh, 16px);
  }

  .actions {
    margin-top: 2.5cqh;
  }
}
</style>
