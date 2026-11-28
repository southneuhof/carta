import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const source = new URL('../../packages/loom-m3/src/', import.meta.url)

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    allowedHosts: true,
  },
  preview: {
    allowedHosts: true,
  },
  resolve: {
    alias: [
      {
        find: /^@southneuhof\/loom-m3$/,
        replacement: fileURLToPath(new URL('index.ts', source)),
      },
      {
        find: /^@southneuhof\/loom-m3\//,
        replacement: fileURLToPath(source),
      },
    ],
  },
})
