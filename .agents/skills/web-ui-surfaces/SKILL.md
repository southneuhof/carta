---
name: web-ui-surfaces
description: Build or review Carta web pages, Loom resources and views, filters, dialogs, routes, and navigation.
---

# Web UI surfaces

Read [DESIGN.md](../../../DESIGN.md). Use the [users resource](../../../apps/web/src/routes/%28authenticated%29/settings/users/users.resource.ts)
as the standard template. Use [web architecture](../../../docs/architecture/web-application-architecture.md)
for transport and [file routing](../../../docs/architecture/file-routing.md) for routes and access.

- Import M3 controls from `@southneuhof/loom-m3-vue`. Search its [installed catalog](../../../apps/web/node_modules/@southneuhof/loom-m3-vue/CATALOG.md). Install workspace dependencies if needed.
- Import framework views, surfaces, inputs, `Icon`, `StatusChip`, `Loader`, `DialogForm`, `ConfirmationDialog`, `ViewTabs`, `TreeTable`, and `TableInput` from `@southneuhof/loom`. Search the [Loom catalog](../../../packages/loom/CATALOG.md).

## Choose surfaces

- Use `defineResource` with shared fields, operation loaders, and writes. Pass it to the highest-level view. Standard views own loading, error, and empty feedback. Use slots for the domain layout.
- List: `<ListView :resource="res" :filters="filters" />`. Configure `load`, `columns`, and the query schema on `list`.
- Detail: `<DetailView :resource="res" :id="id" />` with one card and `sections`. Use `#title` and `#description` for record-derived text. Put `#controls` after automatic actions, with the primary filled action last.
- Form: `<FormView :resource="res" mode="create" />` or `mode="edit" :id="id"`. Use `<Form v-bind="form" />` with `defineForm` for standalone composition. Follow [$build-resource-form](../build-resource-form/SKILL.md).
- Use `DialogForm` for contextual inputs, `ConfirmationDialog` for yes/no actions, `Dialog` for reference or batch previews, and `Sheet` for inspection beside a list.
- Use `ViewTabs` with parent-owned stable strings and `v-model` for local switches, or `RoutedTabItem` for child routes. A local switch reuses the loader and query. Use M3 `Tabs`, `TabsList`, `TabsTrigger`, and `TabsContent` for compound local tabs.
- Use `LocationInput` from `@southneuhof/loom/inputs/location` with location operations for coordinate editing. Set `map-provider="openstreetmap"` if needed. Compose app-owned read-only maps and `chart.js` charts in M3 cards.

## Collections

- `#collection` receives ready, non-empty `records`, `rowActions`, and collection controls. Render `<component :is="rowActions" :record="record" />` in cards. Keep the outer card by default. `body-variant="plain"` removes it.
- `#create-action` replaces Create. `#resource-action` follows it and remains available without Create. Use `#row-actions` for extra actions and `#row-actions-view`, `#row-actions-edit`, or `#row-actions-delete` to replace one default.
- Use `list.footerRows` for totals. Provide row keys and `cells` keyed by column or one `fullWidth` cell. Use `exports.list` for snapshot `xlsx`/`pdf` or server `{ permission, formats: [], downloads: [{ label, run }] }`. ListView handles permissions, active query, pending state, and errors.
- `TreeTable` takes nested roots with descendants in `children`. Nest flat rows in the API or loader. Props include `rowKey`, `children`, `treeColumn`, `expandedKeys`/`defaultExpandedKeys`, `subtreeFooterRows`, and `footerRows`. Subtree totals follow the last visible descendant.
- Use ordered `defineTable.columns` and independent `defineDetail.fields`; share display fragments by spread. Format dates and structured values explicitly. Show relation names. On TreeTable, set the renderer on `treeColumn` to keep indentation and expansion. Use `#tree-cell` for full cell replacement.
- Use `Table` with an explicit `source` and definition, `useCollection`, or `useRecord` for custom presentation. Keep standard table states and compact status/date columns beside sticky actions.

## Filters

- Use `ListFilters` with `{ schema, fields, defaults, queryKeys, toDraft }`. Import `z` from `zod/v4`. Declare every key set or cleared. Omit `page`. Validate raw URL values in `toDraft`.
- `#filters` supplies `field(key)`, `draft`, and `setValue`. Use `filter-controls="slot"` when inline controls handle all filters. Keep a `SearchBox` and secondary filter popover as specified in DESIGN.md.
- Pass `query` and replace it on `update:query` for parent ownership. Omit `query` entirely for namespaced URL state and browser Back restoration. Search and valid changes reset paging once. Clearing removes owned keys. Invalid or stale changes keep the prior query.
- Use M3 `ChipGroup selection="single"` and `Chip variant="filter"` with string values. Clicking the active chip clears it. For required selection, initialize the parent value and ignore empty updates. Use `selection="multiple"` for arrays.

## M3 controls

- Set `ariaLabel` on `IconButton` and `SearchBar` (`:aria-label` for dynamic values). Use `Button tone="error"` for destructive actions.
- Compose `Dialog`, `Sheet`, `Popover`, `Menu`, and `Tooltip` with their trigger and content parts. Use `v-model:open` to coordinate visibility and `*Trigger as-child` to wrap controls. Dialog, Sheet, and Popover expose `close`. Use `@select` on `MenuItem` and wrap `Tooltip` with `TooltipProvider`.
- Use `DialogHeader`, `DialogTitle`, `DialogDescription`, and `DialogFooter` in `DialogContent`. In `SheetContent`, use `SheetHeader` and `SheetFooter` with their built-in padding, and a `flex-1 overflow-y-auto px-6 py-3` body.
- `ListItem` defaults to `div`. Use `as="button"` with `:selected`; omit explicit `type` and `aria-pressed` under `checkUnknownProps`. Use the default slot for the headline and `#overline`, `#supporting`, `#leading`, and `#trailing` for other content.
- Use `Card variant="outlined" class="bg-surface-container divide-y divide-outline-variant p-0"` for flat queue rows. For borderless inner cards use `Card variant="filled" class="bg-surface-container-high p-4 gap-4"`.

## Commands and refresh

Use `useResource(resource)` in setup and `command.withContext({ record })` for
row commands. `command.can(...)` combines action permission and server
`allowedOperations`. Include declared row actions in the server roster. When the array exists,
omitted actions are hidden. Keep list-only commands out of detail and
collection-only commands out of rows. List and create need no record gate.
Use `invalidates: ['other-key']` for cross-resource changes and `api.mutate`
for uncertain writes. `delete.run` receives the record.

## Prototype and review

Trace prototype entry, action, return, cancel, hierarchy, and feedback with
running behavior or source. Mark inferred intent. Map the intended interaction
to production components. Treat material interaction changes as design work.
Report significant adaptations in the delivery notes.

Select proof through [$verify-carta-module](../verify-carta-module/SKILL.md).
Trace each changed view to its load or write, access, and refresh. For rendered
proof, run `pnpm verify:ui --config <path.json>`, inspect `report.json` and
`contact-sheet.png` or a single capture, and check layout, overflow, contrast,
and selected behavior. Fix and repeat changed captures with `--routes`.
