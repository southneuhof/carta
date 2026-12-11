# App design

Record user exceptions.

## Shell and navigation

- Use one authenticated shell and main region. On wide screens use a sidebar
  and toolbar. At 375px use a bottom-right navigation pill.
- Omit the narrow shell header. Put logo and name in open navigation.
  Keep toggle/close fixed. Leave bottom clearance.
- Use public/sign-in shells. On child entry select permitted manifest entries.
  Hide empty groups.

## Page structure

- Use default CRUD views. Align colons in one `defineDetail` card with `sections`.
- Use bare `<header>` and `<h1>` on non-CRUD pages. Right-align actions or filters.
  Use `PageHeader` for CRUD or drill-down with `backTo`.
  Omit banners, repeats, and slogans.
- Frame peers with `Card variant="outlined" class="bg-surface-container p-4 gap-4"`.
  Keep the list card around grids. Use borderless inner
  `Card variant="filled" class="bg-surface-container-high p-4 gap-4"` or `surface-container-highest`.
- Use flat `ListItem as="button"` rows, `:selected` and `divide-y divide-outline-variant`.
- Show primary work first and fields once. Keep detail and tabs read-first with
  `Detail` or `Card`. Use `DialogForm` for edits and `Dialog` for reference data.
- Frame one child collection below detail. For routed tabs use
  `ViewTabs`, `RoutedTabItem`, and `AppRouterView`.
- In split views, widen primary work, preselect a record, and show comparisons.
- Use `gap-2` between sections, cards, or panels, `gap-6` between labeled fields
  side by side, and `gap-1` for compact label/value or icon rows.
- Order name/reference, status, dates, amounts. Use Table/Cards when both help.

## Actions and forms

- Keep default Create and compact row actions. Use M3 `Button` in bars.
  Put form actions in footers.
- Keep automatic Edit (`outlined`) and Delete (`outlined`, `tone="error"`) first.
  Put `#controls` rightmost in `text`, `outlined`, primary `filled` order.
- Use named `IconButton variant="standard"` for familiar tools, `tonal` when active.
  Label unclear, domain-specific, and primary actions.
- Use `#leading` or `#trailing` icons for labeled bar and reference actions and
  standalone destructive actions. Use trailing `arrow-right-up` for navigation
  and `table`/`layout-grid` for Table/Cards.
- Omit icons on routine footer actions, unselected repeats, recovery links, and text tabs.
- Keep `SearchBox` visible. In narrow panes or with 2+ secondary filters, use
  an icon-triggered `Popover`. For one quick filter use
  `ChipGroup selection="single"` with `Chip variant="filter"`. Use
  `filter-controls="slot"` for all-inline filters. Use compact, equal-height `field(key)` controls on wide rows.
- Use `FormView` for pages, `DialogForm` for short edits, `ConfirmationDialog` for
  yes/no, `Dialog` for utilities/previews, and `Form` inside containers.
- In `SheetContent`, use `SheetHeader`, a scrollable `flex-1 overflow-y-auto px-6 py-3`
  body, and `SheetFooter`. Use `SheetTrigger`.
- In `sections`, put prerequisites first. Use disabled Loom inputs or text for
  computed values.

## Controls and values

- Use M3 controls from `@southneuhof/loom-m3-vue` and framework controls from
  `@southneuhof/loom`. Use props, slots, and utilities. Align left edges.
- Use `-` for empty values, one chip style per page, relation names, labeled
  `StatusChip`, and previews or named attachment links.
- Use one locale and `tabular-nums` for dates, hours, currency.
- Use round `filled` primary and `outlined`, `tonal`, or `text` secondary buttons.
- Use clear type steps, `text-on-surface-variant` metadata, subtle borders,
  and light/dark contrast.

## Access and feedback

- Use links to navigate and buttons to act. Show focus, order headings, name
  icon buttons, and respect reduced motion.
- Keep narrow reading order. Isolate wide table scroll. Avoid nested traps.
- Distinguish loading, empty, no-match, forbidden, and error. Keep input on failure.
  Block repeat submits. Confirm destructive effects. Flag stale data on refresh failure.
