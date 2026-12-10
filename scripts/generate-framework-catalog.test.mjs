import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { buildFrameworkCatalogs } from './generate-framework-catalog.mjs'

test('framework catalogs stay synchronized with Loom and Sprindle source exports', () => {
  const outputs = buildFrameworkCatalogs()
  const byFile = new Map(outputs.map((item) => [item.path, item.content]))
  const loomEntry = outputs.find((item) => item.path.endsWith('packages/loom/CATALOG.md'))
  const sprindleEntry = outputs.find((item) => item.path.endsWith('packages/sprindle/CATALOG.md'))

  assert.ok(loomEntry)
  assert.ok(sprindleEntry)

  assert.match(loomEntry.content, /\[public Loom entry point\]\(src\/index\.ts\)/)
  assert.match(loomEntry.content, /`DetailView` \| `[^`]+`/)
  assert.match(loomEntry.content, /`DateInput` \| [^|\n]*`withTimePicker`/)
  assert.match(loomEntry.content, /Import `ViewTabs` from `@southneuhof\/loom`/)
  assert.match(loomEntry.content, /^\| `ViewTabs` \| [^\n]+\| `panel` \|/m)
  assert.match(loomEntry.content, /\| `StatusChip` \|[^\n]+`interactive`/)
  assert.match(loomEntry.content, /`invalidates`/)
  assert.match(loomEntry.content, /`useCollection<TRecord, TQuery>/)
  assert.match(loomEntry.content, /`runHonoMutation\(operation, request\)`/)
  assert.doesNotMatch(loomEntry.content, /\| `html` \|/)
  assert.doesNotMatch(loomEntry.content, /`ConfirmationDialogActions`/)

  const contracts = loomEntry.content.split('## High-traffic component contracts')[1]?.split('\n## ')[0]
  assert.ok(contracts)
  assert.match(contracts, /table: TableProps<TRecord, TQuery, TContext>/)
  assert.match(contracts, /filters\?: ListFilters<TQuery, TFilterInput, TContext>/)
  assert.match(contracts, /collection: CollectionSlotProps<TRecord, TQuery>/)
  assert.match(contracts, /teleport\?: DatepickerTeleportTarget/)
  const builtInRenderers = loomEntry.content.split('## Built-in form renderers')[1]?.split('\n## ')[0]
  assert.ok(builtInRenderers)
  assert.doesNotMatch(builtInRenderers, /\| `canvas` \|/)
  const mediaInputs = loomEntry.content.split('### `@southneuhof/loom/inputs/media`')[1]?.split('\n## ')[0]
  assert.ok(mediaInputs)
  assert.match(mediaInputs, /Register `mediaRenderers` for [^\n]*`canvas`/)
  assert.match(mediaInputs, /^\| `DrawingCanvas` \|/m)
  assert.match(loomEntry.content, /`defineTable` and `defineDetail`[^\n]+top-level `labels`[^\n]+`sortable` and `read`[^\n]+`format` inside `cell`/)
  assert.match(loomEntry.content, /`apps\/web\/src\/manifest\/navigation\.ts` declares `kind`, `name`, `title`, `icon`, `description`, and `routes` for `VisibleNavigationModule`\. Append new modules after the existing entries\./)
  const resourceContracts = loomEntry.content.split('## Resource custom commands and exports')[1]?.split('\n## ')[0]
  assert.ok(resourceContracts)
  assert.match(resourceContracts, /writes as command objects[^\n]+read-only loaders as functions in `actions`/)
  assert.match(resourceContracts, /definition\.bind\(useResourceRuntime\(\)\)/)
  assert.match(resourceContracts, /createResourceRouteAccess\(resources\)/)
  assert.match(loomEntry.content, /`update` options:[^\n]+`load`[^\n]+`toDraft`/)
  assert.match(resourceContracts, /withContext\(\{ record \}\)/)
  assert.match(resourceContracts, /exports\.list\.downloads/)
  assert.match(resourceContracts, /run\(context: \{ query: TQuery; signal: AbortSignal \}\)/)

  assert.match(sprindleEntry.content, /`detail` \| [^|\n]*`run`/)
  assert.match(sprindleEntry.content, /`list` \| [^|\n]*`query\{defaultSort,defaultOrder,enumFilters\}`/)
  assert.match(sprindleEntry.content, /`lockRow<T>\(db: LockDb, table: T, id: string, options\?: LockRowOptions\)`/)
  assert.match(sprindleEntry.content, /`readMultipart\(c, options\)`/)
  assert.match(sprindleEntry.content, /`pinnedOrder`, `searchColumns`, `virtual`/)

  for (const [filePath, expected] of byFile) {
    assert.equal(readFileSync(filePath, 'utf8'), expected, `${filePath} is stale; run pnpm run catalog:generate`)
  }
})
