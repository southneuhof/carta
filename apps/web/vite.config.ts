import { fileURLToPath, URL } from 'node:url'

import { loadEnv, type Plugin } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import VueRouter from 'vue-router/vite'
import { schemaBoundaryPlugin } from './scripts/schema-boundary.mjs'
import { fileRouteOptions } from './src/router/file-routing/options'
import { navigation } from './src/manifest/navigation'

const legacyLoomColors: Plugin = {
  name: 'carta:legacy-loom-colors',
  enforce: 'pre',
  transform: {
    filter: { id: /\/packages\/loom\/src\/.*\.vue$/ },
    handler(source) {
      const code = source.replace(/rgb\((var\(--md-sys-color-[\w-]+\))(?:\s*\/\s*(\d*\.?\d+)(%)?)?\)/g, (_match, color: string, opacity?: string, percent?: string) => {
        if (opacity === undefined) return color
        const weight = percent ? `${opacity}%` : `calc(${opacity} * 100%)`
        return `color-mix(in srgb, ${color} ${weight}, transparent)`
      })
      if (code !== source) return { code, map: null }
    },
  },
}

const domSpecs = [
  'components/**/*.spec.ts',
  'framework/acceptance/*.spec.ts',
  'framework/adapters/{bundle,data/normalize}.spec.ts',
  'framework/hono/*.spec.ts',
  'framework/identity.spec.ts',
  'router/__tests__/{guards,navigation,nested-navigation}.spec.ts',
  'routes/**/*.spec.ts',
  'utils/__tests__/services.spec.ts',
]

export default defineConfig(({ command, mode }) => {
  const isTest = Boolean(process.env.VITEST)
  const env = loadEnv(mode, process.cwd(), '')
  const rawPort = env.WEB_PORT
  const port = rawPort === undefined || rawPort === '' ? Number.NaN : Number(rawPort)
  if (command === 'serve' && !isTest) {
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('WEB_PORT is missing or invalid in apps/web/.env. Set WEB_PORT to a port 1-65535.')
    }
  }
  const validPort = Number.isInteger(port) && port >= 1 && port <= 65535 ? port : undefined
  const schemaBoundary = schemaBoundaryPlugin()
  return {
    envPrefix: ['VITE_', 'GOOGLE_MAP_API_KEY'],
    server: {
      port: validPort,
      strictPort: true,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
    preview: {
      port: validPort,
      strictPort: true,
    },
    plugins: [
      schemaBoundary,
      !isTest && tailwindcss(),
      legacyLoomColors,
      !isTest && VueRouter(fileRouteOptions(navigation)),
      vue({
        script: {
          defineModel: true,
        },
      }),
    ],
    optimizeDeps: {
      include: ['vue', 'vue-router', 'pinia', 'zod', 'zod/v4', 'date-fns', 'hono/client', 'vue-sonner', 'tailwind-merge', 'dompurify', 'vuedraggable', '@vuepic/vue-datepicker', '@vueuse/core'],
      rolldownOptions: {
        plugins: [schemaBoundary],
      },
    },
    worker: {
      plugins: () => [schemaBoundaryPlugin()],
    },
    resolve: {
      dedupe: ['vue', 'vue-router'],
      alias: [
        {
          find: '@',
          replacement: fileURLToPath(new URL('./src', import.meta.url)),
        },
        {
          find: /^@southneuhof\/loom$/,
          replacement: fileURLToPath(new URL('../../packages/loom/src/index.ts', import.meta.url)),
        },
        {
          find: /^@southneuhof\/sdk$/,
          replacement: fileURLToPath(new URL('../../packages/sdk/src/index.ts', import.meta.url)),
        },
        {
          find: /^@southneuhof\/sdk\//,
          replacement: fileURLToPath(new URL('../../packages/sdk/src/', import.meta.url)),
        },
      ],
    },
    esbuild: isTest
      ? undefined
      : {
          jsxFactory: 'h',
          jsxFragment: 'Fragment',
        },
    test: {
      css: false,
      isolate: false,
      maxWorkers: 2,
      pool: 'threads',
      testTimeout: 30000,
      hookTimeout: 30000,
      teardownTimeout: 10000,
      projects: [
        {
          extends: true,
          test: { name: 'node', exclude: [...configDefaults.exclude, ...domSpecs] },
        },
        {
          extends: true,
          test: {
            name: 'dom',
            include: domSpecs,
            environment: 'jsdom',
            setupFiles: [fileURLToPath(new URL('./src/test/setup.ts', import.meta.url))],
          },
        },
      ],
    },
  }
})
