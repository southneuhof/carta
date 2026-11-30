import { defineConfig } from 'astro/config'

export default defineConfig({
  srcDir: './fixtures/src',
  vite: { build: { sourcemap: 'hidden' } },
})
