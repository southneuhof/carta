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

## Motion

Loom M3 uses shared motion tokens for its animations. Components respond to the browser's reduced motion preference.
