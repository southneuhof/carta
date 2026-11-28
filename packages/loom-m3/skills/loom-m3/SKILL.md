---
name: loom-m3
description: Select, install, theme, and test Material 3 Expressive Vue 3 controls from @southneuhof/loom-m3.
---

# Loom M3

Use `@southneuhof/loom-m3` for Material 3 Expressive UI controls. Use `@southneuhof/loom` for Carta resources, Views, `defineForm`, `StatusChip`, and routed `Tabs`.

Read the [component catalog](../../CATALOG.md) for all models, props, slots, and root `data-slot` values. The catalog is at `packages/loom-m3/CATALOG.md` in Carta.

## Install and configure

Use Tailwind CSS v4. Import the controls by name from `@southneuhof/loom-m3`. For a project with `src/main.css`, use this configuration.

```css
@import "tailwindcss";
@import "@southneuhof/loom-m3/styles/theme.css";
@source "../node_modules/@southneuhof/loom-m3/src";

:root {
  --md-ref-typeface-brand: "Brand Font", sans-serif;
  --md-ref-typeface-plain: "Body Font", sans-serif;
}
```

Set the `@source` path relative to the stylesheet. Point it to the package source in a workspace. Set the typeface variables after the theme import. Add `@import "@southneuhof/loom-m3/styles/semantic-extension.css";` with the other imports if you need info, success, or warning color roles.

To install source files with shadcn-vue, set the registry in `components.json`. Replace `https://example.com/r` with the hosted registry URL.

```json
{
  "registries": {
    "@loom-m3": "https://example.com/r/{name}.json"
  }
}
```

Run `npx shadcn-vue@latest add @loom-m3/<name>`. For example, run `npx shadcn-vue@latest add @loom-m3/button`. Import the controls from their installed `src/components/` directories. Import `tailwindcss` and `./styles/theme.css` in `src/main.css` for registry installs. Tailwind scans the installed source in `src/`.

## Select controls

### Actions

- Use `Button` when an action has a visible label. Use `IconButton` for an icon-only action and give it an accessible name.
- Set `tone="error"` on a `Button`, `IconButton`, or `SplitButton` for a destructive action.
- Use `SplitButton` for one default action with a separate trigger for related alternatives. Place `SplitButtonMenuItem` elements in its `menu` slot.
- Use `ButtonGroup` with `ButtonGroupItem` for peer actions or toggle choices. Set `type="none"` for actions. Set `type="single"` or `type="multiple"` for selection. Set `variant="connected"` for connected segments.
- Use `Fab` for the main action on a screen. Use `FabMenu` to open a set of related floating actions.

### Containment

- Use `Card` to group related information. Use `Accordion` for sections that open within the page.
- Use `Dialog` for a decision or task that needs focus. Use `Sheet` for a panel attached to the left, right, or bottom edge. Supply `DialogTitle` or `SheetTitle` for the accessible name.
- Use `Menu` for commands from a trigger and `ContextMenu` for commands on a target. Use `Popover` for anchored content that needs interaction. Use `Tooltip` for help associated with a trigger.

### Navigation

- Use `NavigationBar` for primary destinations at the bottom of a compact screen. Use `NavigationRail` for primary destinations at the side of a wider screen.
- Use Loom M3 `Tabs` for local panels in the same view. Use Loom routed `Tabs` when selection changes the route.
- Use `Toolbar` to group commands for the current surface. Use `SearchBar` to enter and submit a search query.

### Selection

- Use `TextField` for one line of text. Use `variant="outlined"` for a visible border or `variant="filled"` for a filled surface. Use `Textarea` for multiple lines.
- Use `Select` for a fixed list of options. Use `Combobox` when the user must search for options.
- Use `Checkbox` for independent choices, `RadioGroup` to select one of several visible options, and `Switch` for an on or off setting. Use `ChipGroup` for compact choices such as filters. Use `Slider` to select values on a numeric scale.
- Use `DatePicker` with `mode="inline"` for a calendar in the page. Use `mode="modal"` when the user opens the calendar and confirms a date. Bind a date string in `YYYY-MM-DD` format.

### Communication

- Use `Badge` for a count or dot beside a control. Use `Snackbar` for a short status message or an undo action.
- Use `LinearProgress` or `CircularProgress` for progress. Use `LoadingIndicator` for a wait with unknown duration. Use `Skeleton` to reserve space for content that is loading.

## Use icons and motion

Pass custom icons through slots. Leave structural icon slots empty to use the built-in Material Symbols Rounded SVGs. Keep string icon props out of the component API.

Set the exact radius of an animated pill to `calc(min(height, width) / 2)`. Use length values or CSS variables for `height` and `width`. Keep `9999px` out of the animated radius. Use the theme motion tokens and respect `prefers-reduced-motion`.

## Verify behavior

Find interactive controls by WAI-ARIA role and accessible name. Use a catalog `data-slot` value to locate a specific part. Assert the Reka UI `data-state` value after user input when the state is part of the behavior. Check keyboard operation and focus return for overlay controls. Check animated changes with reduced motion enabled.

Run `pnpm --filter @southneuhof/loom-m3 test:browser` after behavior changes. Run `pnpm --filter @southneuhof/loom-m3 verify:registry` after registry changes.
