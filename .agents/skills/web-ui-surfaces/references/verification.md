# UI review and completion gate

Every changed `apps/web` module must pass all three gates before marking
implementation `Current`. Source review alone does not prove rendered layout,
hierarchy, or contrast.

## 1. Static and lint gate

- Run `pnpm verify:module --scope web --fast` during edits. This checks web
  lint, types, and surface architecture.
- Resolve each new native-control lint warning
  (`button`, `input`, `select`, `textarea`, `table`, `form`). Keep a warning only for a
  justified `#row-actions` or `#actions` slot override where no Loom component
  fits.
- Confirm any custom component still has an unsupported requirement verified
  against [capabilities.md](capabilities.md).

## 2. Source contract trace

- Trace one create or edit flow from `load` through draft mapping, `submit`,
  and cache invalidation, and one custom command through `allowedOperations`,
  `command.can`, `command.run`, and cross-resource `invalidates`.
- Confirm changed pages follow [web-ui-surfaces](../SKILL.md) and
  [DESIGN.md](../../../../DESIGN.md) with no `:deep(...)` Loom overrides,
  consistent explicit locale and `tabular-nums`, and `-` empty placeholders.

## 3. Rendered visual inspection

1. Select representative changed routes for desktop light captures at 1440 px.
   Skip Loom `FormView` and `DetailView` routes that use only built-in renderers
   and sections. Include changed forms with a custom input component,
   `#input:<key>`, inline `TableInput`, or custom `#body` or `#controls` layout.
   Include changed custom workspaces, such as those with `ViewTabs`, `TreeTable`,
   M3 `ChipGroup`, or `Sheet`.
2. Capture dark mode only when you edit theme CSS, Chart.js or canvas colors,
   or explicit `dark:` overrides. Use route `click` entries to capture open
   `Sheet`, `Popover`, and `Dialog` states or a switch to the Cards view.
   Run `pnpm verify:ui --config <path.json>` from the repository root.
   See [Runtime proof](../../verify-carta-module/references/runtime.md#browser-proof-only-when-selected).
3. Read `report.json`. Open the generated `contact-sheet.png` with one
   `view_image` call. Open an individual PNG if its panel looks wrong or the
   run has only one capture. Check layout, spacing, hierarchy, overflow, and
   contrast against [DESIGN.md](../../../../DESIGN.md).
4. Apply visual fixes in one batch. Use `--routes` to capture only the changed
   routes again. Run one full `pnpm verify:module` at the end.

Select automated proof through [$verify-carta-module](../../verify-carta-module/SKILL.md).
For documentation-only changes, check source facts, links, and scope.
