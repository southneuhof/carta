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

  assert.match(loomEntry.content, /`DetailView` \| `[^`]+`/)
  assert.match(loomEntry.content, /`DateInput` \| [^|\n]*`withTimePicker`/)
  const m3 = loomEntry.content.split('## Material 3 UI controls\n')[1]?.split('\n## ')[0]
  assert.ok(m3)
  assert.match(m3, /Import these controls from `@southneuhof\/loom-m3-vue`\./)
  assert.match(m3, /^\| Component \| Models and props \| Slots \| Events \|$/m)
  assert.match(m3, /^\| `IconButton` \| [^|\n]*`v-model:selected`[^|\n]*`width`[^|\n]*\| `selected`, `default` \|/m)
  assert.match(m3, /^\| `Dialog`, `DialogTrigger`, `DialogContent`[^|\n]*\| `Dialog` \(`v-model:open`[^)]*\)[^|\n]*`DialogContent` \([^)]*`variant`[^)]*`showClose`/m)
  assert.match(m3, /^\| `Sheet`, `SheetTrigger`, `SheetContent`[^|\n]*\| `Sheet` \(`v-model:open`[^)]*\)[^|\n]*`SheetContent` \([^)]*`side`, `showDragHandle`, `showClose`\)/m)
  assert.match(m3, /^\| `Menu`, [^|\n]*`MenuItem`[^|\n]*\|[^|\n]*\|[^|\n]*\| `MenuItem`[^|\n]*\(`@select`\)/m)
  assert.ok(m3.includes('- `ButtonVariant = "elevated" | "filled" | "tonal" | "outlined" | "text"`'))
  assert.ok(m3.includes('- `CardVariant = "elevated" | "filled" | "outlined"`'))
  assert.ok(m3.includes('- `SheetSide = "right" | "bottom" | "left"`'))
  assert.match(m3, /^\| `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` \|/m)
  assert.match(loomEntry.content, /Import `ViewTabs` from `@southneuhof\/loom`/)
  assert.match(loomEntry.content, /^\| `ViewTabs` \| [^\n]+\| `panel` \|/m)
  assert.match(loomEntry.content, /Import `Icon` from `@southneuhof\/loom`\.[^\n]*Set `name` to a RemixIcon tag[^\n]*\(src\/components\/base\/remixicon-tags\.ts\)/)
  assert.match(loomEntry.content, /\| `StatusChip` \|[^\n]+`interactive`/)
  assert.match(loomEntry.content, /`ChipFilter` \| [^|\n]*`selection`/)
  assert.match(loomEntry.content, /`invalidates`/)
  assert.match(loomEntry.content, /`useCollection<TRecord, TQuery>/)
  assert.match(loomEntry.content, /`downloadBlob\(response: Response, fallbackFilename: string\)`/)
  assert.match(loomEntry.content, /`runHonoMutation\(operation, request\)`/)
  assert.doesNotMatch(loomEntry.content, /\| `html` \|/)
  assert.doesNotMatch(loomEntry.content, /`ConfirmationDialogActions`/)

  const contracts = loomEntry.content.split('## High-traffic component contracts')[1]?.split('\n## ')[0]
  assert.ok(contracts)
  assert.match(contracts, /collection: CollectionSlotProps<TRecord, TQuery>/)
  assert.match(contracts, /teleport\?: DatepickerTeleportTarget/)
  assert.match(contracts, /mapProvider\?: 'openstreetmap' \| 'google'/)
  assert.match(loomEntry.content, /`defineTable` and `defineDetail`[^\n]+top-level `labels`[^\n]+`sortable` and `read`[^\n]+`format` inside `cell`/)
  assert.match(loomEntry.content, /`apps\/web\/src\/manifest\/navigation\.ts` declares `kind`, `name`, `title`, `icon`, `description`, and `routes` for `VisibleNavigationModule`\. Append new modules after the existing entries\./)
  const resourceContracts = loomEntry.content.split('## Resource custom commands and exports')[1]?.split('\n## ')[0]
  assert.ok(resourceContracts)
  assert.match(resourceContracts, /writes as command objects[^\n]+read-only loaders as functions in `actions`/)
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
