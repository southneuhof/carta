# UI review

Use this procedure when [$verify-carta-module](../../verify-carta-module/SKILL.md)
selects rendered proof. Use [DESIGN.md](../../../../DESIGN.md) for layout and
accessibility criteria.

1. Use `pnpm verify:ui --config <path.json>` for the selected route and state.
   Use route `click` entries for a sheet, popover, dialog, or view switch.
   Follow the [runtime instructions](../../verify-carta-module/references/runtime.md#browser-proof-only-when-selected).
2. Read `report.json`. Open the contact sheet or the single capture. Check
   layout, spacing, hierarchy, overflow, contrast, and the selected behavior.
3. Fix the affected UI and repeat the selected captures with `--routes`.

For source review, trace changed operations from the view to its load or write,
permission, and refresh. Check custom controls against the
[capability guide](capabilities.md).
