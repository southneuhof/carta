---
title: Theming
description: Set the Loom M3 color palette and use the Material 3 design tokens.
---

The Loom M3 theme defines color, typography, shape, elevation, and motion as CSS custom properties. Components use roles such as `--md-sys-color-primary` and `--md-sys-color-on-primary` for their colors.

## Palette

The light palette applies by default. Add one of these classes to the root HTML element to select another palette.

| Class | Palette |
| --- | --- |
| `dark` | Dark |
| `light-hc` | High contrast light |
| `dark-hc` | High contrast dark |

Set custom color roles after the theme import. Set the corresponding `on-*` role with each surface or action color so text remains legible.

## Shape

The corner-radius tokens set the corner shape of components. Use the [shape library](/shape-library/) for named outlines and morphs.

## Motion

Vue, React, and Astro use the motion rules in Loom M3 Core. The component pattern determines which motion rules apply.

| Component | Motion |
| --- | --- |
| [Accordion](/components/accordion/) | The panel expands or collapses as the trigger corners and chevron change. These changes use the same spring timing. |
| [Menu](/components/menu/) and related popups | The menu reveals from its anchor edge as its items move in from the opposite direction. The surface retracts on close. Context menus, select menus, combobox lists, popovers, and docked date pickers use the same pattern. |
| [Dialogs](/components/dialog/) and [sheets](/components/sheet/) | Dialogs and sheets animate their surfaces and scrims on open and close. Modal date and time pickers use dialog motion. |
| [Search View](/components/search-view/) | Docked results use the menu reveal. Full-screen search uses the dialog transition. |
| [Tooltip](/components/tooltip/) | Plain and rich tooltips scale between 80% and 100% and fade on open and close. Scale uses the fast spatial spring curve. Opacity uses the fast effects spring curve. |
| [Wavy circular progress](/components/progress/) | An indeterminate arc grows and shrinks as it moves clockwise. A six-second cycle includes four eased quarter-turn pulses. |

Loom M3 uses the CSS curves published for web implementations of the Expressive motion scheme. [Material 3 motion specs](https://m3.material.io/styles/motion/overview/specs)

Components respond to the browser's reduced motion preference. For example, tooltips appear without a scale transition and wavy circular progress displays a static arc.
