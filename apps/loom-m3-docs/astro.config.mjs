import { fileURLToPath } from 'node:url'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import vue from '@astrojs/vue'
import { defineConfig } from 'astro/config'
import expressiveCode from 'astro-expressive-code'
import { close, createIndex } from 'pagefind'

const site = process.env.LOOM_M3_DOCS_URL

const search = {
  name: 'pagefind',
  hooks: {
    async 'astro:build:done'({ dir, logger }) {
      try {
        const { index, errors } = await createIndex()
        if (!index || errors.length) throw new Error(errors.join('\n') || 'Pagefind could not create the index.')

        const indexed = await index.addDirectory({ path: fileURLToPath(dir) })
        if (indexed.errors.length) throw new Error(indexed.errors.join('\n'))

        const written = await index.writeFiles({ outputPath: fileURLToPath(new URL('pagefind/', dir)) })
        if (written.errors.length) throw new Error(written.errors.join('\n'))
        logger.info(`Indexed ${indexed.page_count} pages for search.`)
      } finally {
        await close()
      }
    },
  },
}

export default defineConfig({
  site,
  server: { port: 5181 },
  vite: {
    optimizeDeps: { include: ['reka-ui'], exclude: ['tailwind-merge'] },
  },
  integrations: [
    expressiveCode(),
    mdx(),
    vue(),
    search,
    ...(site ? [sitemap()] : []),
  ],
})
