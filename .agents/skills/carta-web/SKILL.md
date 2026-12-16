---
name: carta-web
description: Build or review Carta web pages, Loom resources and views, filters, dialogs, routes, and navigation.
---

# Web UI surfaces

Read [DESIGN.md](../../../DESIGN.md) for layout and visual rules. Use the [users resource](../../../apps/web/src/routes/%28authenticated%29/settings/users/users.resource.ts) as the standard template, [web architecture](../../../docs/architecture/web-application-architecture.md) for API transport, and [file routing](../../../docs/architecture/file-routing.md) for routes and access.

- Import M3 controls (`Button`, `Card`, `Chip`, `ChipGroup`, `Dialog`, `IconButton`, `ListItem`, `Menu`, `Popover`, `Sheet`, `Tooltip`) from `@southneuhof/loom-m3-vue` ([catalog](../../../apps/web/node_modules/@southneuhof/loom-m3-vue/CATALOG.md)). Import views, inputs, `Icon` (typed `RemixIconName` names such as `add`, not `plus`), `StatusChip` (takes `value` + `options` as `Record<string, { label, color, variant? }>`, or `color`, `variant`, `label`; not `tone`), `Loader`, `SearchBox`, `FilterPopover`, `DialogForm`, `ConfirmationDialog`, `ViewTabs`, `TreeTable`, and `TableInput` from `@southneuhof/loom` ([catalog](../../../packages/loom/CATALOG.md)).

## Surfaces and collections

- Define one `defineResource` with shared fields, loaders, and writes, and pass it to `ListView`, `DetailView`, or `FormView`. Standard views own loading, error, and empty states. Follow [DESIGN.md interface copy rules](../../../DESIGN.md#interface-copy) for all user-facing text and table footers.
- Consistent view slots (`PageHeader`, `ListView`, `DetailView`, `FormView`): put custom top-right primary or workflow triggers in `#header-actions`; use `#title`, `#description`, or `#header` for the title block; `#toolbar` for utility tools and view switches (such as `Table`/`Cards` `ViewTabs`) beside `SearchBox`; `#inline-filters` only for compact inline filters (never action buttons or view switches); `#above-body` for a strip above the body card; `#row-actions` to append row buttons; singular `#export-action`, `#edit-action`, `#delete-action`, `#row-view-action`, `#row-edit-action`, `#row-delete-action` to replace one built-in button; and `#loading`, `#error`, `#refresh-error`, `#empty` for async states.
- Use `FormView` (`/create` and `/:id/edit` via `resource.create.route` and `resource.update.route`) for standard resource CRUD, `DialogForm` for any other form inside a module, `ConfirmationDialog` for non-delete yes/no actions (`ListView` and `DetailView` already render a built-in delete button and confirmation dialog with optional `confirmTitle` and `confirmMessage` whenever `resource.delete` is defined), `Dialog` for previews, and `Sheet` for side inspection. Use `ViewTabs` with parent `v-model` for local view switches or `RoutedTabItem` for child routes.
- Import `LocationInput` from `@southneuhof/loom/inputs/location` (`map-provider="openstreetmap"` when needed). Install `chart.js` on demand when a module adds charts inside M3 `Card`s.
- Keep `defineTable.columns` and `defineDetail.fields` independent and share field configs by spread. Table columns take display keys (`label`, `read`, `renderer`, `props`, `format`, `cell`, `align`, `sortable`), not `type`. `read` receives `(record, context)`, not `{ record }`; column `align` is `'start' | 'center' | 'end'` (not `'right'`). Use built-in display `format` (`'date'`, `'datetime'`, `'time'`, `'currency'`, `'number'`) rather than raw ISO date strings. In `footerRows` / `subtreeFooterRows`, column cells use `{ text }` (not `{ value }`) or `{ fullWidth: true, text }`.
- `#collection` receives ready, non-empty `records` and `rowActions` (`<component :is="rowActions" :record="record" />`); `body-variant="plain"` drops the outer card.
- For hierarchical CRUD lists, use `<ListView :resource="..." :tree="{ rowKey, children, treeColumn, subtreeFooterRows, expandOnSearch: true }">` and nest flat API rows inside `resource.list.load`. Reserve standalone `TreeTable` for embedded or non-`ListView` surfaces; set a column renderer on `treeColumn` to preserve indentation and expansion.
- Keep `ListView` for CRUD table or card-grid pages. For non-CRUD custom workspaces (split queues, triage desks, dashboards), build an unboxed `<header>` with `useCollection(() => ({ source }))` (exposes `.records`, `.loading`, `.error`, `.empty`, `.query`, `.refresh`, `.updateQuery`, `.replaceQuery` — not `.data`), `SearchBox`, and standalone `<FilterPopover :filters="..." :query="collection.query.value" @update:query="collection.replaceQuery" />` (or default slot inputs with `:active-count`, `@apply`, `@reset`) instead of forcing `ListView` or hand-rolling M3 `Popover`. Bind standalone tables with `<Table v-bind="table" :data="rows" />` (not `:definition="..."`; neither `Table` nor `TreeTable` accepts a `:loading` prop).
- Configure list exports in `exports.list` with `permission` at the list level; custom `downloads` entries take `{ label, run }` only (no `key` or `permission`).
- In `apps/web/src/manifest/index.ts`, set `pathPrefix` on a navigation module when its route URLs share a prefix different from `name`.

## Filters and query state

- Pass `:filters` (`ListFilters<TQuery, TInput>` with `z` from `zod/v4`, passing TS query/input types rather than `typeof schema`; schema output maps directly to query params with no `toQuery`) to `ListView` rather than hand-rolling a filter popover or manual `:query`. Declare every key of `TQuery` in `queryKeys` (never UI-only field names), omit `page`, and validate raw URL values in `toDraft`. Use `variant: 'chip'` on `radio` or `checkbox-group` filter fields when chip selection is needed inside the popover.
- Use `#inline-filters` only for compact label-free controls and list their keys in `filters.inlineKeys` so they stay out of the built-in popover (which hides when all fields are inline).
- Omit `:query` on `ListView` so it owns namespaced URL state and browser Back restoration; bind `:query` and `@update:query` only when an ancestor must own query state.
- For filter chips, use `ChipGroup` (`selection="single"` or `"multiple"`) with `Chip variant="filter"`. Clicking an active single chip clears it; initialize the ref and ignore empty updates when a selection is required.

## M3 controls and commands

- Set `ariaLabel` (not `aria-label`) on `IconButton` and `SearchBar`. Use `Button tone="error"` for destructive actions.
- Wrap `Tooltip` in `TooltipProvider`, use `*Trigger as-child` on popups, and handle `MenuItem` via `@select`.
- For selectable `ListItem` rows, set `as="button"` and `:selected` and omit explicit `type` and `aria-pressed` under `checkUnknownProps`.
- Call `useResource(resource)` in setup and `command.withContext({ record })` for row commands. `command.can(...)` combines action permission with server `allowedOperations`.
- Use `invalidates: ['other-key']` on `defineResource` writes or `invalidateResourceData(useFrameworkQueryClient(), { resource, related })` from `@southneuhof/loom` for manual cross-resource refreshes (never `queryClient.invalidate(...)` or `@tanstack/vue-query`), and `api.mutate` for writes with uncertain outcomes. `delete.run` receives the record.
