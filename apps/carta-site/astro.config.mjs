import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import vue from '@astrojs/vue'
import { defineConfig } from 'astro/config'
import expressiveCode from 'astro-expressive-code'

export default defineConfig({
  site: 'https://carta.southneuhof.tech',
  trailingSlash: 'always',
  vite: {
    build: { cssMinify: 'lightningcss' },
    ssr: { noExternal: ['@southneuhof/loom-m3-core', '@southneuhof/loom-m3-astro', '@southneuhof/loom-m3-web'] },
  },
  integrations: [
    expressiveCode({
      defaultProps: { frame: 'none', wrap: true },
      styleOverrides: { frames: { frameBoxShadowCssValue: "none" } },
      useDarkModeMediaQuery: false,
      themeCssSelector: theme => `[data-theme="${theme.type}"]`,
    }),
    mdx(),
    vue(),
    sitemap({ customPages: ['https://carta.southneuhof.tech/'] }),
  ],
})
