import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { packageExports } from '../../scripts/generate-framework-catalog.mjs'

const output = new URL('./src/content/docs/reference/', import.meta.url)
await mkdir(output, { recursive: true })

const packages = [
  {
    title: 'Sprindle',
    intro: 'Use [routes and scopes](/docs/sprindle/routes/) to choose an operation. Import the entity definition from the entity entry point and the PostgreSQL adapter from the pg entry point.',
    example: "import { defineEntity } from '@southneuhof/sprindle/entity'\nimport { list, detail } from '@southneuhof/sprindle'",
  },
  {
    title: 'Loom',
    intro: 'Start with a [resource](/docs/loom/resources/) for shared fields and operations. Import views from the main entry point. Use the smaller entry points for optional inputs and the file manager.',
    example: "import { defineResource, ListView, type CollectionQuery } from '@southneuhof/loom'",
  },
  {
    title: 'Spool',
    intro: 'For [print and Excel exports](/docs/loom/exports/), use the main entry point for browser functions. Use the Vue entry point for reactive state and report components.',
    example: "import { preparePrint, writeXlsx } from '@southneuhof/spool'\nimport { usePrint, useXlsx } from '@southneuhof/spool/vue'",
  },
]

for (const { title, intro, example } of packages) {
  const name = title.toLowerCase()
  const root = fileURLToPath(new URL(`../../packages/${name}/`, import.meta.url))
  const lines = [
    '---', `title: ${title} API`, `description: Public imports and type declarations for ${title}.`, '---',
    intro, '', '```ts', example, '```', '',
    'Each heading is an import path. Expand a function or type to inspect its declaration. Follow the source links for implementations and Vue components.', '',
    '<label class="symbol-filter" hidden>Find an export<input type="search" placeholder="Filter by name" /><output></output></label>', '',
  ]
  for (const { specifier, symbols } of packageExports(root)) {
    lines.push('<section class="entry-point">', '', `## ${specifier}`, '')
    for (const type of [false, true]) {
      const entries = symbols.filter(symbol => symbol.type === type)
      if (!entries.length) continue
      lines.push('<section class="exports">', '', type ? '### Types' : '### Values', '')
      for (const { name: symbol, path, line, signature } of entries.sort((a, b) => a.name.localeCompare(b.name))) {
        const href = `https://github.com/southneuhof/carta/blob/main/packages/${name}/${path.replaceAll('\\', '/')}#L${line}`
        const source = `<a href="${href}" aria-label="View ${symbol} source">Source</a>`
        const code = signature?.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
        const symbolName = `<code>${symbol}</code>`
        const label = code
          ? `<details><summary>${symbolName}</summary><pre data-pagefind-ignore><code>${code}</code></pre></details>`
          : symbolName
        lines.push(`<div class="symbol" data-export="${symbol}">${label}${source}</div>`, '')
      }
      lines.push('</section>', '')
    }
    lines.push('</section>', '')
  }
  await writeFile(new URL(`${name}.md`, output), lines.join('\n'))
}

const contract = JSON.parse(await readFile(new URL('../api/.carta/openapi.json', import.meta.url), 'utf8'))
const lines = [
  '---', 'title: Starter endpoints', 'description: Requests, permissions and response codes in the starter OpenAPI contract.', '---',
  'This page lists the operations in the starter’s OpenAPI document. Your project can replace the starter modules and their access rules. A missing permission code does not imply anonymous access. Check the route’s inherited scope and session requirements.', '',
  'Open `/openapi.json` on your API server for the complete schemas. See the [HTTP wire protocol](/docs/http/) for response bodies and [OpenAPI generation](/docs/sprindle/openapi/) to sync a changed contract.', '',
]
const paths = Object.entries(contract.paths).sort(([a], [b]) => a.localeCompare(b))
let section
for (const [path, methods] of paths) {
  const group = path.split('/')[1]
  if (group !== section) {
    section = group
    lines.push(`## /${group}`, '')
  }
  for (const [method, operation] of Object.entries(methods)) {
    lines.push(`### ${method.toUpperCase()} ${path}`, '')
    const permission = operation['x-permission']
    if (permission) lines.push(`Required permission code \`${permission}\``, '')
    const parameters = operation.parameters ?? []
    const body = operation.requestBody?.content['application/json']?.schema
    const schema = body?.$ref ? contract.components.schemas[body.$ref.split('/').at(-1)] : body
    const inputs = parameters.map(param => [param.name, param.in, param.required, param.schema])
    for (const [key, field] of Object.entries(schema?.properties ?? {})) {
      inputs.push([key, 'body', schema.required?.includes(key), field])
    }
    if (inputs.length) {
      lines.push('| Input | In | Required | Type |', '|---|---|---|---|')
      for (const [key, location, required, field] of inputs) {
        const type = field.enum?.join(', ') ?? (Array.isArray(field.type) ? field.type.join(' or ') : field.type) ?? field.$ref?.split('/').at(-1) ?? 'See schema'
        lines.push(`| \`${key}\` | ${location} | ${required ? 'Yes' : 'No'} | ${type} |`)
      }
      lines.push('')
    }
    lines.push(`HTTP responses include ${Object.keys(operation.responses).join(', ')}.`, '')
  }
}
await writeFile(new URL('endpoints.md', output), lines.join('\n'))
