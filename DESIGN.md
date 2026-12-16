# App design

Single source of truth for `apps/web` visual and layout rules. An explicit user requirement can override a rule; record the exception in the module design.

## Shell and navigation

- Use one authenticated shell with one main content region: persistent sidebar and global toolbar on wide screens, and a bottom-right navigation pill at `375px`.
- On narrow screens, omit the shell header, show the logo and app name at the top of the expanded navigation panel, keep toggle and close controls fixed, and leave bottom clearance for the pill.
- Public and sign-in pages use their own shell.
- On direct entry to any child route, derive the active menu item from the permission-filtered navigation manifest and hide empty groups.

## Page structure

- Use default `ListView` (including `<ListView :tree="...">` for hierarchical CRUD lists), `DetailView`, and `FormView` layouts for standard CRUD pages. Keep one `DetailView` card with a single `defineDetail` map and `sections` so label colons align.
- On non-CRUD pages (dashboards, split queues, custom workspaces), use an unboxed `<header>` with `<h1>` and any workspace controls instead of card chrome; reserve `PageHeader` for CRUD views or drill-down pages that need `backTo` and card toolbar chrome. Omit decorative banners, repeated titles, and slogans.
- Frame peer sections below `DetailView` in `Card variant="outlined" class="bg-surface-container p-4 gap-4"`. Keep `ListView`'s default outer `Card` around `#collection` card grids.
- Never nest two same-tone outlined cards. Step inner cards up to borderless `Card variant="filled" class="bg-surface-container-high p-4 gap-4"` or `bg-surface-container-highest`.
- Inside a list or queue card, use flat `ListItem` rows with `divide-y divide-outline-variant` (`as="button"` and `:selected` for clickable selection rows) instead of nested cards.
- Show primary work first and display each field once. Keep detail pages and detail tabs read-first using `Detail` or a read-only `Card`; open `DialogForm` for edits and `Dialog` for infrequent reference data.
- Place a single operational child collection in a framed `Card` below `DetailView`. For multiple sections with separate URLs, use `ViewTabs` with `RoutedTabItem` and `AppRouterView`.
- In split workspaces, give the primary work pane clear width dominance, preselect a default record so no blank stub appears, and keep comparison context visible.
- Spacing: use `gap-2` between sections, stacked cards, and panels; `gap-6` horizontally between side-by-side form fields; and `gap-1` for compact label-value pairs or icon rows.
- Order scan columns and cards as primary name or reference, status, dates, then amounts. Add a `Table` / `Cards` `ViewTabs` switch only when both views serve the task.

## Actions and forms

- Keep default `ListView` Create and compact row actions. Place custom top-right primary or workflow triggers in `#header-actions` (never in `#inline-filters` or `#toolbar`). Use M3 `Button` in action bars and never repeat form footer actions in the page header.
- On `DetailView`, keep automatic Edit (`variant="outlined"`) and Delete (`variant="outlined" tone="error"`) first. Place `#header-actions` rightmost, ordered left-to-right from `text`, `outlined`, to the primary `filled` action last.
- Use `IconButton variant="standard"` with an accessible name for familiar utility tools (filter, columns, export, refresh, view, edit, delete, close), switching to `variant="tonal"` when active. Add text labels for domain-specific, ambiguous, or primary actions.
- Use `#leading` or `#trailing` icons on labeled bar actions, reference triggers, and standalone destructive actions. Use trailing `arrow-right-up` for navigation links and `table` / `layout-grid` for Table/Cards switches.
- Omit icons on routine form or dialog footer actions, repeated unselected list or card buttons, inline recovery links, and text-driven domain tabs.
- Keep `SearchBox` visible. On `ListView`, configure all filters through `:filters` so the built-in toolbar filter popover owns secondary filters, URL state, active badges, and reset; on non-`ListView` surfaces with secondary filters, reuse Loom's `FilterPopover` instead of hand-rolling M3 `Popover`. Keep `#inline-filters` (with those keys listed in `filters.inlineKeys`) strictly for compact inline filters (such as `ChipGroup selection="single"` with `Chip variant="filter"`); place presentation switches (such as `Table` / `Cards` `ViewTabs`) in `#toolbar` beside Filter, Columns, and Export. Keep horizontal toolbar and `#inline-filters` rows single-line, compact, equal-height, and free of stacked field labels (use chips, placeholders, or `aria-label`; reserve stacked labels for vertical forms and filter popovers).
- Surface selection: `FormView` (`/create` and `/:id/edit` wired to `resource.create.route` and `resource.update.route`) for standard resource CRUD, `DialogForm` for any other form inside a module, `ConfirmationDialog` for yes/no confirmations, `Dialog` for reference utilities or batch previews, `Form` inside existing containers, and `Sheet` (`SheetTrigger` + `SheetContent`) for edge panels.
- Inside `SheetContent`, place `SheetHeader`, a scrollable `flex-1 overflow-y-auto px-6 py-3` body, and `SheetFooter`.
- In multi-section `sections`, put prerequisite fields before dependent fields. Render computed values with disabled Loom inputs or plain typography, never faux-input boxes.

## Controls and values

- Import M3 controls from `@southneuhof/loom-m3-vue` and framework surfaces from `@southneuhof/loom`. Style with props, slots, and utility classes. Keep left edges optically aligned, and avoid layout shift on state changes by start-aligning variable-width controls (such as toggleable filter chips or dynamic counts) rather than right-anchoring them beside sibling controls.
- Use `-` for empty values, one chip style per page, relation names rather than raw IDs, human-readable labels rather than raw enum codes (such as `In Service` instead of `in_service`) in `StatusChip` and inline text, previews or named links for attachments, and human-readable locale formatting (Loom display `format: 'date' | 'datetime' | 'time' | 'currency'` or `Intl.DateTimeFormat`, never raw ISO `YYYY-MM-DD` / `YYYY-MM-DD HH:mm` strings) with `tabular-nums` for dates, hours, and currency.
- Keep dense list and queue rows visually quiet: show at most one `StatusChip` per row (render secondary state or metadata as `text-on-surface-variant` text) and never stack colored chips vertically inside repeated rows; reserve multiple inline chips for detail headers.
- Use round `Button variant="filled"` for primary actions and `outlined`, `tonal`, or `text` for secondary actions.
- Keep clear typography steps, `text-on-surface-variant` for metadata, restrained borders, and readable contrast in light and dark themes.

## Interface copy

- First ask whether a string should exist at all. Delete captions that restate a label or value, hints that pre-empt worries the user never had, and text defending design choices or fixed bugs.
- Never place internal backend or spec invariants (locking, sequence monotonicity, sync guarantees, schema details) in labels, captions, empty states, or table footers.
- Keep copy only when users cannot act without it: real consequences before a destructive action, unseen scope or compatibility constraints, blank-state next steps, and units or formats on bare values.

## Access and feedback

- Use links to navigate and buttons to act. Keep focus visible, headings ordered, icon buttons named, and reduced motion respected.
- Preserve reading order on narrow screens, isolate wide table scroll, and avoid nested scroll traps.
- Keep loading, empty, no-match, forbidden, and error states distinct. Preserve user input on failure, prevent duplicate submits, confirm destructive writes with consequences, and flag stale data when a post-write refresh fails.
