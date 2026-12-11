---
name: web-ui-surfaces
description: Build or review Carta apps/web pages, Loom Views, resources, filters, dialogs, custom workspaces, routes, and navigation.
---

# Web UI surfaces

Read [DESIGN.md](../../../DESIGN.md) for visual rules and check the
[capability guide](references/capabilities.md) when choosing between similar
controls. Search the [Loom catalog](../../../packages/loom/CATALOG.md) for public exports.
Follow its source links for component props and slots.

| When you need | Open |
|---|---|
| Public components and renderers | [Loom catalog](../../../packages/loom/CATALOG.md) |
| Control disambiguation (filters, dialogs, trees, maps, charts, exports) | [Capability guide](references/capabilities.md) |
| Visual framing, M3 emphasis, icons, filter layout, alignment, dark mode | [DESIGN.md](../../../DESIGN.md) |
| Forms, lookups, `TableInput`, and file uploads | [$build-resource-form](../build-resource-form/SKILL.md) |
| Routes, navigation, parents, Back targets | [File routing](../../../docs/architecture/file-routing.md) |
| API schemas, transport, query ownership | [Web architecture](../../../docs/architecture/web-application-architecture.md) |
| Prototype-based UI translation | [Prototype translation](references/prototype-translation.md) |

## Composition defaults

1. **Use the highest-level Loom owner.** Build CRUD, directory, detail, tree,
   and form modules with `defineResource`, `defineTable`, `defineDetail`,
   `defineForm`, `ListView`, `DetailView`, `FormView`, `Form`, `TreeTable`, and
   `TableInput` from `@southneuhof/loom`. Do not write native `<table>` or
   `<form>` elements or manual `reactive()` CRUD pages. Before writing routes
   for a new module, open
   `apps/web/src/routes/(authenticated)/settings/users/users.resource.ts` and
   mirror its structure:
   - Resource: Use a plain `defineResource` with shared `fields`, operation
     loaders, and submit handlers. Use `@/framework/api` for the OpenAPI client.
   - Directory: Use `<ListView :resource="resource" />`.
   - Detail: Use `<DetailView :resource="resource" :id="id" />`.
   - Create and edit: Use `<FormView :resource="resource" mode="create" />`
     or `<FormView :resource="resource" mode="edit" :id="id" />`.
   - Standalone form: Use `<Form v-bind="form" />` with `defineForm`.
2. **Use the canonical UI controls.** Import pure M3 controls from
   `@southneuhof/loom-m3-vue`. Import framework views, surfaces, inputs, `Icon`,
   `StatusChip`, `Loader`, `DialogForm`, `ConfirmationDialog`, and
   `ViewTabs` from `@southneuhof/loom`.
   Use `IconButton` for icon-only actions, `Button tone="error"` for
   destructive actions, and `Sheet` with `SheetContent` for an edge panel.
   Use `Card variant="outlined" class="bg-surface-container p-4 gap-4"` when
   a card needs a surface and padding. Use Loom `StatusChip` for semantic
   display statuses. Check [capabilities.md](references/capabilities.md) and
   [CATALOG.md](../../../packages/loom/CATALOG.md) before writing local
   wrappers. Use component props, slots, and utility classes.
3. **Follow [DESIGN.md](../../../DESIGN.md) for layout, emphasis, icons, and filters.**
   Gate custom actions with `command.can` and server `allowedOperations`.

## M3 composition

- Set the `ariaLabel` prop on `IconButton` and `SearchBar` for an accessible
  name. Under `checkUnknownProps`, use `:aria-label` for a dynamic value.
- Use `ViewTabs` from `@southneuhof/loom` for local `Table` / `Cards` switches
  and for routed tabs with `RoutedTabItem` targets.
- Compose `Dialog`, `Sheet`, `Popover`, `Menu`, and `Tooltip` from their parts.
  Use `v-model:open` to control visibility. `Dialog`, `Sheet`, and `Popover`
  also expose `{ close }` in the default slot. Add `as-child` to the trigger
  when it wraps an existing control. Use `@select` on `MenuItem` and wrap
  `Tooltip` with `TooltipProvider`.
- `SheetHeader` and `SheetFooter` provide `px-6`. `SheetContent` leaves body
  padding to the caller. Wrap the body with `flex-1 overflow-y-auto px-6 py-3`.
  Place actions in `SheetFooter`.
- `ListItem` renders a `div` by default. Put the headline in the default slot.
  Use `#overline`, `#supporting`, `#leading`, and `#trailing` for other content.
  Pass `as="button"` for a clickable row. `ListItem` sets `type="button"`
  automatically. Bind `:selected` to set the active state and keep the
  component's selected background. `checkUnknownProps` rejects explicit `type`
  or `aria-pressed` props on `ListItem`.
- In `ListView`, add extra row `IconButton` actions in `#row-actions`. Use
  `#row-actions-view` to replace View. Keep status and date columns compact
  with `whitespace-nowrap` or `min-w-*` so sticky row actions leave room for
  trailing columns.

## Resource and data binding

Set `load` on `list`, `detail`, and `update`. Set `toDraft` on `update`
when the editable shape differs from the record. Declare `invalidates` for
cross-resource refresh. Use `api.mutate` when a custom write needs the app's
uncertain-write handling.

Use view slots or `useRecord` for custom record presentation. Use
`useCollection` for a custom collection. Use `useResource(resource)` in
setup for commands. A delete callback receives the record.

Use [$verify-carta-module](../verify-carta-module/SKILL.md) to select proof.
If it selects visual inspection, follow the [UI review guide](references/verification.md).
