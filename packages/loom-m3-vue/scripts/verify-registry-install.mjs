import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { access, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const registry = new URL('../public/r/', import.meta.url)
const workspace = await realpath(fileURLToPath(new URL('../../../', import.meta.url)))
const core = fileURLToPath(new URL('../../loom-m3-core/', import.meta.url))
const manifest = JSON.parse(await readFile(new URL('../registry.json', import.meta.url), 'utf8'))
const components = manifest.items.filter(item => item.type === 'registry:ui').map(item => item.name)
const coreManifest = JSON.parse(await readFile(join(core, 'package.json'), 'utf8'))
const archive = `southneuhof-loom-m3-core-${coreManifest.version}.tgz`
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'

function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const env = cwd ? { ...process.env, CI: 'true', TMPDIR: dirname(cwd) } : process.env
    const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'inherit', 'inherit'], shell: command === 'pnpm.cmd' })
    child.once('error', reject)
    child.once('close', (code, signal) => {
      if (code === 0) resolve()
      else reject(new Error(`${command} ${args.join(' ')} exited with ${signal ?? code}`))
    })
  })
}

async function makeConsumerDirectory() {
  const systemTemp = process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:\\Windows', 'Temp') : '/tmp'
  const roots = new Set([process.env.TMPDIR || tmpdir(), systemTemp])
  const errors = []
  for (const root of roots) {
    try {
      const parent = await realpath(root)
      const path = relative(workspace, parent)
      assert(path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path), `${parent} is inside the workspace`)
      return await mkdtemp(join(parent, 'loom-m3-registry-'))
    } catch (error) {
      errors.push(error)
    }
  }
  throw new AggregateError(errors, 'Could not create a consumer directory outside the workspace')
}

let coreTarball
let coreMetadata

async function serveRegistry(request, response) {
  if (request.method === 'GET' && request.url === `/npm/${archive}`) {
    response.writeHead(200, { 'Content-Type': 'application/octet-stream' }).end(coreTarball)
    return
  }
  if (request.method === 'GET' && decodeURIComponent(request.url) === `/npm/${coreManifest.name}`) {
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(coreMetadata)
    return
  }

  const match = /^\/([a-z0-9-]+\.json)$/.exec(request.url)
  if (request.method !== 'GET' || !match) {
    response.writeHead(404).end()
    return
  }

  try {
    const content = await readFile(new URL(match[1], registry))
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(content)
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end()
  }
}

function json(value) {
  return JSON.stringify(value, null, 2) + '\n'
}

async function scaffold(directory, port) {
  const files = {
    'package.json': json({
      name: 'loom-m3-vue-registry-consumer',
      private: true,
      type: 'module',
      dependencies: { vue: '^3.5.39' },
      devDependencies: {
        '@tailwindcss/vite': '^4.3.5',
        '@vitejs/plugin-vue': '^6.0.7',
        tailwindcss: '^4.3.5',
        typescript: '6.0.2',
        vite: '^8.1.4',
        'vue-tsc': '^3.3.11',
      },
    }),
    '.npmrc': `@southneuhof:registry=http://127.0.0.1:${port}/npm/\n`,
    'tsconfig.json': json({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        strict: true,
        skipLibCheck: true,
        types: ['vite/client'],
        paths: { '@/*': ['./src/*'] },
      },
      include: ['src/**/*.ts', 'src/**/*.vue'],
      vueCompilerOptions: { strictTemplates: true, dataAttributes: ['data-*'] },
    }),
    'vite.config.ts': `import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
`,
    'components.json': json({
      $schema: 'https://shadcn-vue.com/schema.json',
      style: 'new-york',
      typescript: true,
      tailwind: { config: '', css: 'src/main.css', baseColor: 'neutral', cssVariables: true },
      aliases: { components: '@/components', utils: '@/lib/utils', ui: '@/components/ui' },
      registries: { '@loom-m3': `http://127.0.0.1:${port}/{name}.json` },
    }),
    'index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <title>Loom M3 registry consumer</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
    'src/main.css': '@import "tailwindcss";\n@import "./styles/tailwind.css";\n',
    'src/main.ts': `import { createApp } from 'vue'
import App from './App.vue'
import './main.css'

createApp(App).mount('#app')
`,
  }
  for (const [file, content] of Object.entries(files)) {
    const path = join(directory, file)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, content)
  }
}

const app = `<script setup lang="ts">
import { ref } from 'vue'
import { AppBar } from '@/components/app-bar'
import { Button } from '@/components/button'
import { Carousel, CarouselItem } from '@/components/carousel'
import { Combobox, ComboboxAnchor, ComboboxContent, ComboboxInput, ComboboxItem } from '@/components/combobox'
import { DatePicker, DateRangePicker } from '@/components/date-picker'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/dialog'
import { SearchView } from '@/components/search-view'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/select'
import { SplitButton, SplitButtonMenuItem } from '@/components/split-button'
import { TextField } from '@/components/text-field'
import { TimePicker, TimePickerDialog } from '@/components/time-picker'

const color = ref('blue')
const colors = ref(['blue'])
const query = ref('')
</script>

<template>
  <main>
    <AppBar variant="search" title="Trails">
      <template #search><SearchView placeholder="Find a trail" /></template>
    </AppBar>
    <Carousel layout="center-aligned-hero" ariaLabel="Trails">
      <CarouselItem>Lakeside</CarouselItem>
      <CarouselItem>Meadow</CarouselItem>
    </Carousel>
    <Button>Save</Button>
    <SplitButton>
      Save options
      <template #menu>
        <SplitButtonMenuItem>Save a copy</SplitButtonMenuItem>
      </template>
    </SplitButton>
    <Dialog>
      <DialogTrigger>Open settings</DialogTrigger>
      <DialogContent>
        <DialogTitle>Settings</DialogTitle>
      </DialogContent>
    </Dialog>
    <TextField label="Name" />
    <Select v-model="color">
      <SelectTrigger label="Color" />
      <SelectContent>
        <SelectItem value="blue">Blue</SelectItem>
      </SelectContent>
    </Select>
    <Select v-model="colors" multiple>
      <SelectTrigger label="Colors" />
      <SelectContent match-width>
        <SelectItem value="blue">Blue</SelectItem>
      </SelectContent>
    </Select>
    <Combobox v-model="colors" multiple>
      <ComboboxAnchor>
        <ComboboxInput v-model="query" aria-label="Search colors" />
      </ComboboxAnchor>
      <ComboboxContent match-width>
        <ComboboxItem value="blue">Blue</ComboboxItem>
      </ComboboxContent>
    </Combobox>
    <DatePicker label="Start date" mode="docked" />
    <DateRangePicker label="Date range" mode="modal-input" />
    <TimePicker mode="scroll" />
    <TimePickerDialog>
      <template #trigger><DialogTrigger>Choose time</DialogTrigger></template>
    </TimePickerDialog>
  </main>
</template>
`

async function checkBuild(directory) {
  const assets = join(directory, 'dist/assets')
  const files = await readdir(assets)
  const css = files.filter((file) => file.endsWith('.css'))
  const js = files.filter((file) => file.endsWith('.js'))
  assert(css.length && js.length, 'Vite must emit CSS and JavaScript')
  const styles = (await Promise.all(css.map((file) => readFile(join(assets, file), 'utf8')))).join('\n')
  const scripts = (await Promise.all(js.map((file) => readFile(join(assets, file), 'utf8')))).join('\n')
  assert.match(styles, /--md-sys-color-primary\s*:/)
  assert.match(styles, /\.m3-state-layer\b/)
  assert.match(scripts, /\bm3-state-layer\b/)
}

await run(process.execPath, [fileURLToPath(new URL('build-registry.mjs', import.meta.url))])

const server = createServer(serveRegistry)
let directory
try {
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  directory = await makeConsumerDirectory()
  await run(pnpm, ['--dir', core, 'pack', '--pack-destination', directory])
  const { port } = server.address()
  coreTarball = await readFile(join(directory, archive))
  coreMetadata = json({
    name: coreManifest.name,
    'dist-tags': { latest: coreManifest.version },
    versions: {
      [coreManifest.version]: {
        ...coreManifest,
        dist: {
          tarball: `http://127.0.0.1:${port}/npm/${archive}`,
          integrity: `sha512-${createHash('sha512').update(coreTarball).digest('base64')}`,
        },
      },
    },
  })
  await scaffold(directory, port)
  await run(pnpm, ['install', '--prefer-offline'], directory)
  await run(pnpm, [
    'dlx', 'shadcn-vue@latest', 'add', '--yes', '--overwrite',
    ...['theme', ...components].map((name) => `@loom-m3/${name}`),
  ], directory)

  const installed = [
    ...manifest.items.flatMap(item => item.files.map(file => file.target)),
  ]
  await Promise.all(Array.from(new Set(installed)).map((file) => access(join(directory, file))))
  await writeFile(join(directory, 'src/App.vue'), app)
  await run(pnpm, ['exec', 'vue-tsc', '--noEmit'], directory)
  await run(pnpm, ['exec', 'vite', 'build'], directory)
  await checkBuild(directory)
  process.stdout.write('Registry install, type check, and production build passed.\n')
} finally {
  try {
    if (server.listening) await new Promise((resolve) => server.close(resolve))
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true })
  }
}
