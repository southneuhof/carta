# UI review and completion gate

Every changed `apps/web` module must pass all three gates before marking
implementation `Current`. Source review alone does not prove rendered layout,
hierarchy, or contrast.

## 1. Static and lint gate

- Run `pnpm verify:module` (covers web lint, type check, and
  `test:surface-architecture`). Wait for it to finish before you run
  `pnpm verify:ui`.
- Resolve every new native-control `vue/no-restricted-syntax` warning
  (`button`, `input`, `select`, `textarea`, `table`, `form`) rather than
  ignoring warnings because ESLint exits `0`. Keep a warning only for a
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

After `pnpm verify:module` finishes, run `pnpm verify:ui --config <path.json>`
from the repository root. See
[Runtime proof](../../verify-carta-module/references/runtime.md#browser-proof-only-when-selected).
Select representative changed routes, typically one per module or surface
pattern. Capture each selected route in desktop light mode (`1440px`), at
mobile width (`375px`), and in dark mode. Add a route only when it shows a
changed pattern that the selected routes do not cover. Keep the browser
`--timeout` at `30000` ms or higher for the first page load on cold Vite.
Read `report.json` and inspect the saved PNGs for layout framing, spacing
(`gap-2`), hierarchy, zero horizontal overflow (`375px`), bottom navigation
pill clearance, and dark-mode contrast. See [DESIGN.md](../../../../DESIGN.md).

Select automated proof through [$verify-carta-module](../../verify-carta-module/SKILL.md).
For documentation-only changes, check source facts, links, and scope.
