import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { access, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const registry = new URL('../public/r/', import.meta.url)
const workspace = await realpath(fileURLToPath(new URL('../../../', import.meta.url)))
const components = ['button', 'split-button', 'dialog', 'text-field', 'select', 'date-picker', 'time-picker']
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'

function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const env = cwd ? { ...process.env, TMPDIR: dirname(cwd) } : process.env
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

async function serveRegistry(request, response) {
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
      name: 'loom-m3-registry-consumer',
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
    'src/main.css': '@import "tailwindcss";\n@import "./styles/theme.css";\n',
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
import { Button } from '@/components/button'
import { DatePicker, DateRangePicker } from '@/components/date-picker'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/select'
import { SplitButton, SplitButtonMenuItem } from '@/components/split-button'
import { TextField } from '@/components/text-field'
import { TimePicker, TimePickerDialog } from '@/components/time-picker'
</script>

<template>
  <main>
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
    <Select>
      <SelectTrigger label="Color" />
      <SelectContent>
        <SelectItem value="blue">Blue</SelectItem>
      </SelectContent>
    </Select>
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
  await scaffold(directory, server.address().port)
  await run(pnpm, ['install', '--prefer-offline'], directory)
  await run(pnpm, [
    'dlx', 'shadcn-vue@latest', 'add', '--yes', '--overwrite',
    ...['theme', ...components].map((name) => `@loom-m3/${name}`),
  ], directory)

  const installed = [
    'src/styles/theme.css',
    'src/lib/cn.ts',
    ...components.map((name) => `src/components/${name}/index.ts`),
  ]
  await Promise.all(installed.map((file) => access(join(directory, file))))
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
