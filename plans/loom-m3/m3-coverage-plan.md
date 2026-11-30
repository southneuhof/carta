# Loom M3 coverage, framework parity, and ripple plan

## Goal

Loom M3 covers every current official Material 3 and M3 Expressive component and variant. `@southneuhof/loom-m3-vue` and `@southneuhof/loom-m3-astro` expose the same families and variants on `@southneuhof/loom-m3-core`. Every interactive M3 surface shows the M3 press ripple.

Base: `76445bd` on `feat/loom-m3-redesign`. Executor: Codex `gpt-6.2-sol` at `high`. Orchestrator reviews each diff and reruns each check.

## Definition of done

1. `node scripts/check-loom-m3-parity.mjs` exits 0. It reads one manifest of official M3 items and proves each required item exists in core CSS, in the Vue package, and in the Astro package.
2. Pressing any ripple host in the Vue workbench and an Astro fixture creates one ripple at the pointer origin. Keyboard activation creates one centered ripple. Disabled hosts create none.
3. All checks in the baseline list pass. `core.css` stays below 25 KB gzip, or the plan records a measured split decision.

## Scope decisions

Rule: implement every component on m3.material.io. When Expressive marks a component "no longer recommended" and names a replacement, implement the replacement and record the mapping in the manifest. Add no alias.

| Official item | Status in Expressive | Decision |
|---|---|---|
| Segmented button | Replaced by connected button group | Manifest maps to `button-group` connected. No new family. |
| Bottom app bar | Replaced by docked toolbar | Manifest maps to `toolbar` docked. |
| Medium and large app bar | Replaced by flexible variants | Build the flexible variants only. |
| Navigation drawer, modal drawer | Replaced by expanded and modal expanded navigation rail | Build modal expanded rail. Manifest maps the drawer to it. |
| Small FAB 40dp | Replaced by FAB 56dp | Skip. |

New families: `app-bar` (small, center-aligned, medium flexible, large flexible, search app bar), `carousel` (multi-browse, uncontained, hero, center-aligned hero, full-screen), `search-view` (docked, full-screen).

Missing variants in present families: FAB solid primary, secondary, tertiary colors. Circular progress wavy. Slider centered, sizes xs to xl, inset icon. List Expressive segmented style. Navigation bar horizontal items at medium width. Navigation rail modal expanded. Tabs scrollable mode. Toolbar with FAB.

Astro gaps: 9 families (`split-button`, `fab-menu`, `sheet`, `context-menu`, `combobox`, `slider`, `snackbar`, `date-picker`, `time-picker`). Prop gaps: client toggle for Button and IconButton, ButtonGroup selection type, Checkbox and Radio error, Switch icons, Chip removable, TextField counter, Menu submenus, NavigationRail client expand.

Out of scope: Astro previews in the docs app, `@southneuhof/loom-m3-react`, `@ui-sdk` upgrade.

## Ripple design

Data shape. Core owns one registry, `rippleHosts`, in `packages/loom-m3-core/src/dom/ripple.ts`. Each entry maps a host `data-slot` to the surface that owns its state layer (`self` or a child `data-slot`), and to a bounded or unbounded shape. One delegated `pointerdown` and `click` listener per document finds the host with `closest()`. Hosts with `data-ripple="off"`, `disabled`, `aria-disabled="true"`, or `data-disabled` get no ripple.

State machine per press: `inactive`, `touch-delay`, `holding`, `waiting-for-click`. Timing follows `@material/web` `md-ripple`: 150 ms touch delay, 450 ms grow, 225 ms minimum press, 375 ms fade, standard easing, initial origin scale 0.2, soft edge rules. Keyboard `click` with `detail === 0` makes a centered ripple. Under `prefers-reduced-motion: reduce` the ripple shows the pressed opacity without growth.

DOM. Each press appends one transient `<span data-slot="ripple" aria-hidden="true">` inside the surface and removes it after the fade. Pseudo-elements stay with the state layer and touch target.

CSS. `ripple.css` in core styles the span with `border-radius: inherit`, `overflow: hidden`, and `--md-state-layer-color`. Every `:active` state layer rule reads `var(--m3-pressed-state-opacity, 0.10)`. The installer sets `data-m3-ripple` on the root element, and that rule sets the variable to the hover opacity. Without JavaScript, the old pressed layer stays.

Install. `installRipple(document)` is idempotent per document and SSR safe. Vue calls it from one `useRipple()` composable in the components that render ripple hosts. Astro hoists one `ripple.ts` script from each host component. Astro bundles it once per page.

## Commits in landing order

```mermaid
flowchart LR
  P["C1 parity manifest and check"] --> R["C2 ripple"]
  R --> V["C3 core and Vue variants"]
  V --> F["C4 core and Vue new families"]
  R --> A["C5 Astro existing gaps"]
  F --> B["C6 Astro new families and variants"]
  A --> B
  B --> D["C7 final verification"]
```

C3 and C5 can run at the same time. C5 runs in a separate worktree and edits only `packages/loom-m3-astro/**`. C4 and C6 wait for their inputs.

### C1 parity manifest and check

- [x] Files: `scripts/check-loom-m3-parity.mjs`, `scripts/check-loom-m3-parity.test.mjs`, `packages/loom-m3-core/m3-manifest.json`, root `package.json` script.
- [x] Change: the manifest lists each official item with `family`, `variants`, and optional `replacedBy`. The script checks core CSS selectors, Vue registry families and props, and Astro component files and props. It prints the missing set.
- [x] Result: the script fails on base and lists the gaps from the audit.
- [x] Verification: the test proves the script fails for a removed Astro component and passes for a complete fixture.

### C2 ripple

- [x] Files: core `dom/ripple.ts`, `styles/ripple.css`, `styles/components/*.css` pressed opacity variable, core exports. Vue `src/lib/useRipple.ts` and host components. Astro `components/ripple.ts` and host components.
- [x] Result: the shared registry covers 54 host slots across 28 manifest families. Chromium checks cover the primary press paths in core, Vue, and Astro.
- [x] Unit and browser: Chromium tests for pointer origin, keyboard center, disabled host, touch scroll cancel, one span per press, span removal.
- [x] Live: workbench and Astro fixture, mid-ripple screenshots of button, chip, list item, checkbox, and tab in light and dark.
- [x] Perf: base JS gzip of the Astro static Button fixture and the Vue Button chunk. Fail if the ripple adds more than 3 KB gzip.

The operator approved the ripple after reviewing the live workbench. Commit `747ef6c` contains C2.

### C3 core and Vue variants

- [x] Files: core component CSS and `types.ts`, Vue families listed in scope, workbench demos.
- [x] Verification: type checks, Vue Chromium tests for new behavior only, `catalog:check`, workbench screenshots of each new variant, `core.css` gzip size.

### C4 core and Vue new families

- [x] Files: new core CSS, Vue `app-bar`, `carousel`, `search-view`, `registry.json`, barrel, workbench demos, docs `component-groups.ts`, `ComponentHeroMedia.astro`, `component-detail-copy.ts`.
- [x] Verification: type checks, Chromium behavior tests (carousel keyboard and snap, app bar scroll collapse, search view open and focus return), `verify:registry`, docs build, docs pages at 1440px and 375px.

### C5 Astro existing gaps

- [x] Files: `packages/loom-m3-astro/**` only.
- [x] Verification: `astro check`, boundary test, Astro Chromium tests for each new interactive family, fixture JS gzip per family.

### C6 Astro new families and variants

- [x] Verification: same as C5. Parity check exits 0.

### C7 final verification

- [x] All 25 commands passed. These include unit and browser tests, type checks, registry install, catalog and architecture checks, lint, builds, and both parity checks. Web lint reported nine existing warnings.
- [x] All 40 public component previews rendered. The new docs examples and the workbench passed in light and dark at 1440px and 375px. All 12 workbench section links worked. The public Carta sign-in check also passed at both widths and themes.
- [x] Compiled core CSS measured 22,109 B gzip against a 25,000 B limit. The static Astro Button fixture sent 2,514 B gzip of JavaScript against a 3,000 B limit.

### Implementation limits

- Carousel has five layouts with native scroll snapping. Items keep their width while they scroll.
- Astro sets the Date Picker entry mode through its public prop. Vue also lets users switch modes in the dialog.

## Decision log

| Time | Decision | Reason |
|---|---|---|
| 2026-12-01 | Deprecated items map to Expressive replacements | No alias rule in `AGENTS.md`. Each replacement already exists or is in scope. |
| 2026-12-01 | Delegated ripple listener with a core host registry | One source for both frameworks. Astro static markup needs no per-element JS. |
| 2026-12-01 | Pressed opacity through one CSS variable | Keeps no-JS pressed feedback and stops double pressed layers. |
| 2026-12-01 | Commit the parity checker as `eb81c82` | Three CLI tests pass. The check exits 1 and reports the 28 core, 28 Vue, and 47 Astro gaps in the plan. Source proofs need browser checks for behavior. |
| 2026-12-01 | Check each new variant by its public value when its implementation lands | A shared `variant` or `mode` prop proves that a control accepts a choice. The checker must also see each supported value before final verification. |
| 2026-12-01 | Move the menu translation to the viewport | Translating individual rows changed scrollable height. Inserting a ripple could reset the scroll position between pointer-down and pointer-up in Select and Combobox. |
| 2026-12-01 | Verify Astro client navigation and the public state-layer helper | A route swap removed the ripple marker. The generic helper changed pressed opacity on controls with no ripple. |
| 2026-12-01 | Keep C2 in the working tree for interaction review | Chromium, the live docs, and the workbench passed. Astro sends 2,213 B gzip. Vue adds 1,832 B gzip. The compiled core CSS is 19,535 B gzip. |
| 2026-12-01 | Start C3 and C5 after ripple approval | Core and Vue use the main checkout. Astro uses a separate checkout at `747ef6c`. |
| 2026-12-01 | Commit C3 as `8a95ed5` | All 16 planned variants are present. Chromium proved modal keyboard focus and new input paths. Core CSS is 20,769 B gzip. |
| 2026-12-01 | Commit C4 as `11bf6bd` | App Bar, Carousel, and Search View pass Vue behavior and production docs checks at both viewport sizes. Core CSS is 22,144 B gzip. |
| 2026-12-01 | Integrate C5 as `60bfc3a` | All nine existing Astro families and ten behavior gaps pass the package checks. The isolated worktree also proved all three time modes and modal date entry. |
| 2026-12-01 | Commit C6 as `82f8b5c` | Astro covers the planned families and variants. The checker reports zero gaps and the Astro browser suite passes. Shared App Bar typography now has rendered browser proof. |
| 2026-12-01 | Reload the docs and Carta web dev servers | They kept stale module resolution after the component files were added. The docs render all 40 previews, and the Carta web server resolves the Vue package entry again. |
| 2026-12-01 | Complete C7 on `feat/loom-m3-redesign` | The regression commands, size checks, and live browser checks passed. |
