import { rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build, type BuildOptions } from 'esbuild'

const root = fileURLToPath(new URL('../', import.meta.url))
await rm(new URL('../dist', import.meta.url), { recursive: true, force: true })

const sharedOptions: BuildOptions = {
  absWorkingDir: root,
  outdir: 'dist',
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node24',
  define: { 'process.env.CARTA_PRODUCTION_BUNDLE': '"1"' },
  external: ['pg-native', 'cloudflare:sockets', 'node:*', '@electric-sql/pglite', 'drizzle-orm/pglite'],
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url || 'file:///index.mjs');" },
  minify: true,
  treeShaking: true,
  sourcemap: process.env.SOURCEMAP === '1',
  outExtension: { '.js': '.mjs' },
}

await build({
  ...sharedOptions,
  entryPoints: { application: 'src/app.ts', server: 'src/server.ts', vercel: 'src/vercel.ts' },
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
})

await build({
  ...sharedOptions,
  entryPoints: { cloudflare: 'src/cloudflare.ts' },
  splitting: false,
})
