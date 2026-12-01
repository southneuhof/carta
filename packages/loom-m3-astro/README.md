# Loom M3 for Astro

Use Astro 5 or 6. Import components by name from [the package entry](index.ts) or by path, such as `@southneuhof/loom-m3-astro/Button.astro`.

Load the core CSS in your site stylesheet. Declare the `ui-sdk` layer first so the core styles take precedence over the UI SDK defaults.

```css
@layer ui-sdk, theme, base, components, utilities;
@import "@southneuhof/loom-m3-core/styles/core.css";
```

Use `@southneuhof/loom-m3-core/styles/tailwind.css` in place of `core.css` if your site uses Tailwind CSS v4.

Static components render HTML and CSS. Interactive components use `@ui-sdk/web` and browser bindings from Loom M3 Web and Core. Use these components directly in Astro pages without a framework island. Put `MenuTrigger` and `MenuContent` inside `Menu`, then put `MenuItem` inside `MenuContent`. Listen for UI SDK DOM events on the element that owns the behavior.

To position a popover against a separate anchor, give `PopoverAnchor` an `id` and pass its CSS selector to the `anchor` prop on `PopoverContent`. To set the value placeholder inside a select trigger, put `SelectValue` in its `value` slot. Use `ToolbarButton` inside `Toolbar` to include the button in arrow-key navigation.

The package exports 120 components. `TooltipProvider` is specific to the Vue and React adapters.

Run `pnpm --filter @southneuhof/loom-m3-astro test:browser` with Playwright Chromium installed to build and verify the Astro fixtures.
