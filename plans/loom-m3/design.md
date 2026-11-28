# Loom M3 Expressive design and migration plan

## Goal

Build `@southneuhof/loom-m3` in `packages/loom-m3` as a Material 3 Expressive Vue 3 component library and `shadcn-vue` custom registry (`@loom-m3`) styled with Tailwind CSS v4 and backed by `reka-ui`. Pair it with a private visual workbench at `apps/loom-m3-workbench`. Upgrade `apps/web` to Tailwind CSS v4, then migrate `@southneuhof/loom` base controls and form inputs onto `@southneuhof/loom-m3` while keeping Carta's application framework inside `packages/loom`.

## Orchestration model

This plan is designed for an orchestrator and worker split on branch `feat/loom-m3-redesign`.

1. The orchestrator owns architecture decisions, specification updates, Codex packet briefs, diff audits, and verification runs.
2. GPT 6.2 Sol executes one bounded Codex packet at a time.
3. No packet starts until the previous packet passes type checks, Vitest browser tests, registry build checks, and visual workbench inspection.
4. Every Codex packet obeys repository rules in `AGENTS.md`, including zero code comments, strict TypeScript types, and minimal diffs within packet scope.

## Architectural decisions

### 1. Package boundary and dual consumption

Carta syncs every directory under `packages/` from its own upstream repository, as documented in `docs/framework-sync.md`. Placing the UI library at `packages/loom-m3` keeps it cleanly separated from Loom's application framework and ready for independent publishing.

- `packages/loom-m3` has zero imports from `@southneuhof/loom`, `@southneuhof/spool`, `vue-router`, `tinymce`, `leaflet`, or `remixicon`.
- Runtime dependencies are restricted to `vue`, `reka-ui`, and `tailwind-merge`.
- External users install components into their own source tree through `npx shadcn-vue@latest add @loom-m3/<name>` from static JSON payloads built from `packages/loom-m3/src`.
- Internal workspace consumers (`packages/loom`, `apps/web`, and `apps/loom-m3-workbench`) import directly from `@southneuhof/loom-m3` and scan `packages/loom-m3/src` with Tailwind v4 `@source`.

### 2. Headless interaction layer

Use `reka-ui` for all accessible popup, focus-trap, roving-tabindex, selection, and WAI-ARIA behaviors.

- Decline Effect UI because it is an experimental Elm-architecture runtime that replaces Vue rather than extending it.
- Decline `@ui-sdk/vue` for now because it entered public beta on November 13, 2026 and introduces breaking-change risk for public `shadcn-vue` consumers.
- Achieve agent reliability on top of `reka-ui` by emitting deterministic `data-slot` attributes on every component part, preserving `reka-ui` `data-state` and ARIA roles, publishing `registry.json`, and shipping a dedicated `loom-m3` agent skill.
- Replace `vue-tippy`, `tippy.js`, and `vaul-vue` in Loom with `reka-ui` `Tooltip`, `Popover`, and `Dialog` components wrapped by `loom-m3`.

### 3. Icon strategy without an icon registry

Use one uniform mechanism for every icon in `loom-m3`: Vue slots. Do not build a runtime `provide` and `inject` icon registry.

- User-supplied icons enter components through slots such as `#leading`, `#trailing`, `#icon`, and `#selected-icon`. Components never accept string icon-name props.
- Each component styles slot icon children (`svg`, `i`, and `span[data-slot="icon"]`) to the exact M3 Expressive pixel dimension for each size token (`xs` through `xl`). Any icon library works in user slots, including Carta's Remixicon `Icon.vue`.
- Controls that require built-in structural glyphs (`Checkbox`, `Switch`, `Select`, `SplitButton`, `Dialog`, `Chip`, and `Menu`) place a minimal inline Material Symbols Rounded 24x24 `<svg>` directly inside the corresponding named slot fallback.
- Animated M3 glyphs, such as the `Checkbox` stroke-draw checkmark and indeterminate bar, remain true inline SVGs rather than font glyphs.
- External `shadcn-vue` consumers get authentic Material Symbols appearance with zero font downloads and zero extra icon packages. Any consumer can override a glyph per usage through its slot or directly in their copied registry file.

### 4. Strict Material 3 Expressive APIs in `loom-m3`

Components in `packages/loom-m3` expose pure Material 3 Expressive prop names, variants, sizes, and shapes with zero Loom-specific props. Where `packages/loom` or `apps/web` expects legacy prop names or `defineForm` field contracts, thin wrapper components inside `packages/loom` translate between Loom contracts and `@southneuhof/loom-m3`.

## Tailwind CSS v4 and Material 3 Expressive token system

Tailwind CSS v4 replaces `apps/web/tailwind.config.js`, `apps/web/postcss.config.js`, `packages/loom/src/styles/state-layers.css`, and `tailwindcss-animate` with CSS-first `@theme` definitions and `@tailwindcss/vite`.

### Color tokens

Store M3 system color roles as full CSS color values in `:root` (light), `.dark`, `.light-mc`, `.light-hc`, `.dark-mc`, and `.dark-hc` stylesheets rather than space-separated RGB triplets.

- Cover the full M3 role set: `primary`, `secondary`, `tertiary`, `error`, all `on-*`, `*-container`, `on-*-container`, `*-fixed`, `*-fixed-dim`, `on-*-fixed`, `on-*-fixed-variant`, `surface`, `surface-dim`, `surface-bright`, `surface-container-lowest`, `surface-container-low`, `surface-container`, `surface-container-high`, `surface-container-highest`, `on-surface`, `on-surface-variant`, `outline`, `outline-variant`, `inverse-surface`, `inverse-on-surface`, `inverse-primary`, `scrim`, `shadow`, and `surface-tint`.
- Map every role directly in `@theme inline` so utilities such as `bg-surface-container-high`, `text-on-surface-variant`, `border-outline-variant`, and opacity modifiers such as `bg-on-surface/12` work natively.
- Fix the defect in `apps/web/tailwind.config.js` line 122 where `outline-variant` ignored `--md-sys-color-outline-variant` and hardcoded 16% `outline`.
- Ship Carta's extra semantic roles (`info`, `success`, `warning` plus their containers and `on-*` pairs) in an opt-in stylesheet `packages/loom-m3/src/styles/semantic-extension.css` so external M3 users get a strict Material 3 token set by default.

### State layers, elevation, focus rings, and touch targets

Replace the 135-line `state-layers.css` variable matrix with one reusable CSS mechanism backed by `color-mix`.

```css
@utility m3-state-layer {
	position: relative;
	isolation: isolate;
	overflow: hidden;
	&::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		pointer-events: none;
		background-color: var(--md-state-layer-color, currentColor);
		opacity: 0;
		transition: opacity var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects);
	}
	&:hover:not(:disabled):not([data-disabled])::before {
		opacity: 0.08;
	}
	&:focus-visible:not(:disabled):not([data-disabled])::before {
		opacity: 0.10;
	}
	&:active:not(:disabled):not([data-disabled])::before {
		opacity: 0.10;
	}
}
```

- Define M3 elevation tokens `--md-sys-elevation-level-0` through `--md-sys-elevation-level-5` as CSS box shadows mapped in `@theme`.
- Define the M3 focus indicator utility with a 3px solid `--md-sys-color-secondary` outline and 2px offset on `:focus-visible`.
- Define an accessible 48px touch-target utility (`::after` hit area expansion) for visual controls shorter than 48px, such as `xs`, `sm`, and `md` buttons, icon buttons, chips, checkboxes, and radios.

### Material 3 Expressive motion physics

Encode the six M3 Expressive spring tokens as CSS custom properties using CSS `linear()` spring curves paired with standard durations.

| Token role | Use case | Target spring behavior |
|---|---|---|
| `fast-spatial` | Button press morph, switch thumb, chip toggle | High stiffness, crisp overshoot |
| `default-spatial` | Dialog, sheet, menu, tab indicator, button group expand | Balanced spring overshoot |
| `slow-spatial` | Full-screen dialog, navigation rail expand | Gentle spatial settle |
| `fast-effects` | State layer opacity, color shift, ripple fade | Critically damped, no overshoot |
| `default-effects` | Backdrop scrim, surface elevation shift | Critically damped, medium settle |
| `slow-effects` | Large area fade, loading state swap | Critically damped, smooth settle |

Under `@media (prefers-reduced-motion: reduce)`, collapse spatial springs to fast effects opacity transitions and zero corner-morph bounce.

### Material 3 Expressive shape scale

Expose the full M3 Expressive corner radius scale in `@theme`:

- `none`: `0px`
- `xs`: `4px`
- `sm`: `8px`
- `md`: `12px`
- `lg`: `16px`
- `lg-increased`: `20px`
- `xl`: `28px`
- `xl-increased`: `32px`
- `xxl`: `48px`
- `full`: `9999px`

Interactive controls use explicit rest, hover, pressed, and selected radius custom properties so shape morphing animates smoothly via `fast-spatial`.

### Configurable typography

Define two reference font variables with clean system fallbacks:

- `--md-ref-typeface-brand`: display and headline roles.
- `--md-ref-typeface-plain`: title, body, and label roles.

Ship all 15 M3 type scale utilities (`display-large` through `label-small`) plus M3 Expressive emphasized variants (`*-emphasized`) with exact size, line height, tracking, and weight tokens. In `apps/web/src/assets/main.css`, Carta overrides both variables to `'Geist Sans', ui-sans-serif, system-ui, sans-serif`.

## Workspace structure

```text
packages/loom-m3/
	package.json
	tsconfig.json
	vitest.config.ts
	vitest.browser.config.ts
	registry.json
	scripts/
		build-registry.mjs
		generate-catalog.mjs
		verify-registry-install.mjs
	skills/
		loom-m3/
			SKILL.md
	src/
		index.ts
		lib/
			cn.ts
			focus.ts
			ripple.ts
		styles/
			theme.css
			tokens.css
			motion.css
			shape.css
			typography.css
			elevation.css
			state-layer.css
			semantic-extension.css
			palettes/
				default-light.css
				default-dark.css
				default-light-hc.css
				default-dark-hc.css
		components/
			button/
			icon-button/
			button-group/
			split-button/
			card/
			chip/
			badge/
			divider/
			list-item/
			dialog/
			sheet/
			menu/
			context-menu/
			popover/
			tooltip/
			tabs/
			accordion/
			skeleton/
			text-field/
			textarea/
			select/
			combobox/
			checkbox/
			radio-group/
			switch/
			fab/
			fab-menu/
			loading-indicator/
			progress/
			slider/
			toolbar/
			navigation-rail/
			navigation-bar/
			search-bar/
			snackbar/
			date-picker/
	public/
		r/
			registry.json
			<item>.json

apps/loom-m3-workbench/
	package.json
	index.html
	vite.config.ts
	tsconfig.json
	src/
		main.ts
		main.css
		App.vue
		sections/
			TokensSection.vue
			ActionsSection.vue
			ContainmentSection.vue
			SelectionSection.vue
			NavigationSection.vue
			CommunicationSection.vue
```

## Component inventory and M3 Expressive anatomy

### Tier 1. Core components required for Loom and Carta

| Component | `reka-ui` base | Key M3 Expressive requirements |
|---|---|---|
| `Button` | `Primitive` | 5 sizes (`xs` 32px, `sm` 40px, `md` 56px, `lg` 96px, `xl` 136px), 5 variants (`elevated`, `filled`, `tonal`, `outlined`, `text`), `round` or `square` default shape, pressed corner morph, toggle selected shape morph, 48px hit area on `xs` and `sm` |
| `IconButton` | `Primitive` | 5 sizes (`xs` through `xl`), 3 widths (`narrow`, `default`, `wide`), 4 variants (`filled`, `tonal`, `outlined`, `standard`), `round` or `square`, toggle selected morph |
| `ButtonGroup` | `ToggleGroupRoot` or container | `standard` and `connected` variants, `xs` through `xl` sizes, 2px inner gap on connected groups, outer full or square corners and inner 4px corners morphing on press and selection, optional spring width expansion on press |
| `SplitButton` | `DropdownMenuRoot` | Leading action button plus trailing chevron button, 2px gap, outer pill corners, inner 4px corners morphing on press, chevron rotates 180 degrees when menu opens, 5 sizes (`xs` through `xl`), 4 variants (`elevated`, `filled`, `tonal`, `outlined`) |
| `Card` | None | 3 variants (`elevated`, `filled`, `outlined`), `md` (12px) shape, optional interactive state layer and elevation shift on hover and press |
| `Chip` and `ChipGroup` | `ToggleGroupRoot` (optional) | 4 M3 chip types (`assist`, `filter`, `input`, `suggestion`), 32px height with 48px hit area, 8px corner radius, elevated or flat styling, filter checkmark morph, input trailing remove slot |
| `Badge` | None | Small dot (6px) and large label (16px height, `max` truncation) anchored to icons or standalone |
| `Divider` | `Separator` | 1px `--md-sys-color-outline-variant`, horizontal or vertical, full-bleed or inset variants |
| `ListItem` | None | One-line (56px), two-line (72px), and three-line (88px) densities, `#leading`, `#overline`, default, `#supporting`, and `#trailing` slots, selected container role and state layer |
| `Dialog` | `DialogRoot` | Basic modal (`28px` corner radius, `surface-container-high`, 24px padding, 16px title-body gap, 24px action gap, scrim) and full-screen dialog variant, optional `#icon` hero slot |
| `Sheet` | `DialogRoot` | Side sheet (`left` or `right`, modal or docked, 16px inner corner radius, 400px max width) and modal bottom sheet (`28px` top radius, drag handle) |
| `Menu` | `DropdownMenuRoot` | `surface-container`, 4px or M3 Expressive vibrant container option, 48px item height, leading icon, trailing shortcut, submenu, divider, and selected check slot |
| `ContextMenu` | `ContextMenuRoot` | Matches M3 `Menu` tokens and item anatomy triggered by context click |
| `Popover` | `PopoverRoot` | `surface-container-high`, elevation level 2, `md` radius, collision-aware positioning and optional trigger-width matching |
| `Tooltip` | `TooltipRoot` | Plain tooltip (`inverse-surface`, `inverse-on-surface`, 4px radius) and rich tooltip (`surface-container`, elevation level 2, 12px radius, title, body, and actions) |
| `Tabs` | `TabsRoot` | Primary tabs (active indicator matches label width, 3px top-rounded bar, stacked icon option) and secondary tabs (full-width 2px bar, inline icon option), scrollable overflow |
| `Accordion` | `AccordionRoot` | M3 list-framed expandable sections with spring height transition and rotating chevron slot |
| `Skeleton` | None | Pulse or shimmer placeholder aligned to `surface-container-highest` and M3 shape tokens |
| `TextField` | None | `filled` (top `xs` radius, bottom active indicator 1px to 2px primary) and `outlined` (full `xs` radius, notched border around floating label), leading and trailing icon slots, prefix, suffix, supporting text, character counter, and error state |
| `Textarea` | None | Shares `TextField` filled and outlined anatomy with auto-resize option |
| `Checkbox` | `CheckboxRoot` | 18px visual box inside 40px state-layer target and 48px touch target, 2px radius, animated inline SVG checkmark and indeterminate dash, error state |
| `RadioGroup` | `RadioGroupRoot` | 20px outer ring inside 40px state-layer target and 48px touch target, animated 10px inner dot, error state |
| `Switch` | `SwitchRoot` | 52x32px track, 16px unselected thumb without icon or 24px with icon, 24px selected thumb, 28px pressed thumb spring morph, optional `#thumb-on-icon` and `#thumb-off-icon` slots |
| `Select` | `SelectRoot` | Exposed dropdown menu using `TextField` filled or outlined trigger anatomy plus M3 `Menu` container |
| `Combobox` | `ComboboxRoot` | Searchable M3 dropdown with filtering, clearable slot, and multi-select chip mode |

### Tier 2. Extended Material 3 Expressive catalog

Build after Loom migration completes:

- `Fab` (`sm`, `md`, `lg` sizes, container color roles, extended FAB) and `FabMenu` (M3 Expressive expandable action menu).
- `LoadingIndicator` (M3 Expressive morphing geometric polygon indicator, contained and uncontained).
- `LinearProgress` and `CircularProgress` (M3 Expressive stop indicator, 4px track gap, optional wavy track variant).
- `Slider` (`reka-ui` `SliderRoot`, M3 Expressive handle bar, stop indicators, value indicator pill, range mode).
- `Toolbar` (docked and floating M3 Expressive toolbars, horizontal and vertical).
- `NavigationRail` (collapsed and expanded M3 Expressive rail) and `NavigationBar`.
- `SearchBar` (pill bar and docked or full-screen search view).
- `Snackbar` (single-line, two-line, action, and close button on `inverse-surface`).
- `DatePicker` (`reka-ui` `DatePicker` and `Calendar`, docked and modal M3 calendar, date range mode).

## `shadcn-vue` registry build and verification

The registry source of truth lives at `packages/loom-m3/registry.json` using the official `shadcn-vue` registry schema (`https://shadcn-vue.com/schema/registry.json`).

- `packages/loom-m3/scripts/build-registry.mjs` compiles `registry.json` and component source files into `packages/loom-m3/public/r/registry.json` and one `packages/loom-m3/public/r/<name>.json` file per registry item.
- A base `theme` registry item distributes `theme.css`, motion, shape, typography, elevation, state layers, and default palettes.
- Every component item declares exact npm `dependencies` (such as `reka-ui`) and `registryDependencies` (such as `theme` or `button`).
- `packages/loom-m3/scripts/verify-registry-install.mjs` creates a clean temporary Vite + Vue + Tailwind v4 project, serves `public/r/` locally, runs `shadcn-vue add` for representative items (`theme`, `button`, `split-button`, `dialog`, `text-field`, `select`), and runs `vue-tsc` plus `vite build` on the temporary consumer app to prove standalone installation works.

## Loom integration and legacy cleanup

After Tier 1 passes visual and browser checks in `apps/loom-m3-workbench`, Phase 3 updates `@southneuhof/loom` and `apps/web`.

### Loom base component migration map

| Current Loom file | Target `@southneuhof/loom-m3` component |
|---|---|
| `Button.vue` | `Button`, `IconButton`, and `SplitButton` |
| `Card.vue` | `Card` |
| `Chip.vue` and `ChipFilter.vue` | `Chip` and `ChipGroup` |
| `Dialog.vue` and `Dialog/*` | `Dialog` |
| `Drawer.vue` | `Sheet` |
| `Menu.vue` and `ContextMenu.vue` | `Menu` and `ContextMenu` |
| `Popover.vue` | `Popover` |
| `Tooltip.vue` | `Tooltip` |
| `Tabs.vue` | `Tabs` |
| `Accordion.vue` and `Disclosure.vue` | `Accordion` |
| `ListItem.vue` | `ListItem` |
| `Skeleton.vue` | `Skeleton` |
| `TextInput.vue`, `TextareaInput.vue`, `PasswordInput.vue`, `NumberInput.vue`, `SearchBox.vue` | `TextField` and `Textarea` |
| `SelectInput.vue` | `Select` and `Combobox` |
| `CheckboxInput.vue`, `CheckboxGroupInput.vue`, `Radio.vue`, `RadioGroupInput.vue`, `Switch.vue` | `Checkbox`, `RadioGroup`, and `Switch` |

### Deletions in Phase 3

- Delete `packages/loom/src/styles/state-layers.css`.
- Delete `apps/web/tailwind.config.js` and `apps/web/postcss.config.js` after Tailwind v4 `@tailwindcss/vite` migration in Phase 1.
- Remove `vue-tippy`, `tippy.js`, `vaul-vue`, and `tailwindcss-animate` from `packages/loom/package.json` and `apps/web/package.json`.
- Remove leftover shadcn classes (`focus:ring-ring`, `text-muted-foreground`, `data-[state=open]:bg-accent`) from Loom's `Dialog.vue`.
- Remove the `#mapDiv` debug CSS rule from `packages/loom/src/styles/framework.css` and `apps/web/src/assets/main.css`.
- Preserve `scripts/check-surface-architecture.mjs` and `scripts/generate-framework-catalog.mjs` compatibility and update catalog output if component source paths change.

## Phased Codex execution packets

Each packet is a self-contained handoff for GPT 6.2 Sol. The orchestrator reviews the diff and runs every listed check before issuing the next packet.

### Packet P1. `packages/loom-m3` foundation, M3 Expressive tokens, registry builder, and workbench

- **Scope.** Create `packages/loom-m3` package config, TypeScript config, Vitest jsdom and Playwright browser configs, `src/lib/cn.ts`, full Tailwind v4 M3 Expressive stylesheets (`tokens.css`, `motion.css`, `shape.css`, `typography.css`, `elevation.css`, `state-layer.css`, `semantic-extension.css`, default light, dark, and high-contrast palettes), `registry.json`, `scripts/build-registry.mjs`, and `apps/loom-m3-workbench` showing `TokensSection.vue`. Add `pnpm dev:m3` to root `package.json`.
- **Checks.** `pnpm install`, `pnpm --filter @southneuhof/loom-m3 type-check`, `pnpm --filter @southneuhof/loom-m3 build:registry`, `pnpm --filter @southneuhof/loom-m3-workbench build`, and Playwright render check of `TokensSection.vue` in light and dark themes.

### Packet P2. Upgrade `apps/web` to Tailwind CSS v4

- **Scope.** Replace `tailwindcss` v3, `autoprefixer`, `postcss`, and `tailwindcss-animate` in `apps/web` with `tailwindcss` v4 and `@tailwindcss/vite`. Convert `apps/web/src/assets/themes/*.css` to full CSS color values, import `@southneuhof/loom-m3/styles/theme.css` and `semantic-extension.css`, map `--md-ref-typeface-brand` and `--md-ref-typeface-plain` to `'Geist Sans'`, add `@source` directives for `packages/loom/src` and `packages/loom-m3/src`, and migrate any broken Tailwind v3 utility syntax in `apps/web` and `packages/loom`.
- **Checks.** `pnpm --filter @southneuhof/framework-web type-check`, `pnpm --filter @southneuhof/framework-web build-only`, `pnpm --filter @southneuhof/framework-web test`, `pnpm run test:surface-architecture`, and visual check of `apps/web` in light and dark themes.

### Packet P3. Tier 1 actions (`Button`, `IconButton`, `ButtonGroup`, `SplitButton`)

- **Scope.** Implement all four M3 Expressive action components in `packages/loom-m3/src/components/`, register them in `registry.json`, add Vitest browser tests covering sizes, press and toggle shape morphing, keyboard navigation, split-button menu open and chevron rotation, and 48px touch targets, and populate `ActionsSection.vue` in `apps/loom-m3-workbench`.
- **Checks.** `pnpm --filter @southneuhof/loom-m3 type-check`, `pnpm --filter @southneuhof/loom-m3 test:browser`, `pnpm --filter @southneuhof/loom-m3 build:registry`, and orchestrator browser inspection of `ActionsSection.vue`.

### Packet P4. Tier 1 containment and navigation (`Card`, `Divider`, `ListItem`, `Badge`, `Skeleton`, `Dialog`, `Sheet`, `Menu`, `ContextMenu`, `Popover`, `Tooltip`, `Tabs`, `Accordion`)

- **Scope.** Implement all 13 containment and navigation components on `reka-ui` with strict M3 Expressive geometry, motion, focus trapping, and `data-slot` attributes. Register all items in `registry.json`, add Vitest browser tests for overlay focus, Escape and outside-click dismissal, tab keyboard switching, and sheet sides, and populate `ContainmentSection.vue` and `NavigationSection.vue`.
- **Checks.** `pnpm --filter @southneuhof/loom-m3 type-check`, `pnpm --filter @southneuhof/loom-m3 test:browser`, `pnpm --filter @southneuhof/loom-m3 build:registry`, and orchestrator browser inspection.

### Packet P5. Tier 1 selection and inputs (`TextField`, `Textarea`, `Checkbox`, `RadioGroup`, `Switch`, `Chip`, `ChipGroup`, `Select`, `Combobox`)

- **Scope.** Implement all nine selection and input controls with filled and outlined `TextField` floating-label and notch geometry, animated SVG `Checkbox` stroke draw, spring `Switch` handle morph, four `Chip` types, and `reka-ui` `Select` and `Combobox`. Register all items in `registry.json`, add Vitest browser tests, and populate `SelectionSection.vue`.
- **Checks.** `pnpm --filter @southneuhof/loom-m3 type-check`, `pnpm --filter @southneuhof/loom-m3 test:browser`, `pnpm --filter @southneuhof/loom-m3 build:registry`, and orchestrator browser inspection.

### Packet P6. Migrate `@southneuhof/loom` onto `@southneuhof/loom-m3`

- **Scope.** Add `@southneuhof/loom-m3` workspace dependency to `packages/loom`, re-implement Loom's base controls and form inputs as thin wrappers over `@southneuhof/loom-m3`, delete `state-layers.css`, `vue-tippy`, `tippy.js`, `vaul-vue`, and leftover shadcn classes, and regenerate `packages/loom/CATALOG.md` if needed.
- **Checks.** `pnpm run type-check`, `pnpm run test`, `pnpm --filter @southneuhof/loom test:browser`, `pnpm run lint`, and live `apps/web` browser verification across list, detail, form, dialog, and narrow-screen navigation flows.

### Packet P7. Tier 2 extended Material 3 Expressive catalog

- **Scope.** Implement `Fab`, `FabMenu`, `LoadingIndicator`, `LinearProgress`, `CircularProgress`, `Slider`, `Toolbar`, `NavigationRail`, `NavigationBar`, `SearchBar`, `Snackbar`, and `DatePicker` in `packages/loom-m3`, add Vitest browser tests, update `registry.json`, and wire `CommunicationSection.vue` plus updated workbench sections.
- **Checks.** `pnpm --filter @southneuhof/loom-m3 type-check`, `pnpm --filter @southneuhof/loom-m3 test:browser`, `pnpm --filter @southneuhof/loom-m3 build:registry`, and orchestrator browser inspection.

### Packet P8. Registry install smoke proof and agent skill

- **Scope.** Implement `scripts/verify-registry-install.mjs`, `scripts/generate-catalog.mjs`, and `packages/loom-m3/skills/loom-m3/SKILL.md` documenting tokens, M3 Expressive variants, slots, and `data-slot` contracts for coding agents.
- **Checks.** Run `verify-registry-install.mjs` end to end against a clean temporary Tailwind v4 Vue app, verify zero TypeScript or Vite build errors, and verify catalog generation is deterministic.

## Verification gate before merge

The branch `feat/loom-m3-redesign` is ready for merge only when every check below passes on the final commit:

1. `pnpm run type-check` passes across all workspace packages and apps.
2. `pnpm run test` and `pnpm --filter @southneuhof/loom-m3 test:browser` and `pnpm --filter @southneuhof/loom test:browser` pass.
3. `pnpm --filter @southneuhof/loom-m3 build:registry` and `verify-registry-install.mjs` pass against a clean temporary Vue app.
4. `pnpm run test:surface-architecture` and `pnpm run lint` pass.
5. `apps/loom-m3-workbench` and `apps/web` pass visual review in Chromium in both light and dark themes.
