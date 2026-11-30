# Loom M3 for Astro

Import components by name from `@southneuhof/loom-m3-astro` or directly from a component path such as `@southneuhof/loom-m3-astro/Button.astro`.

Load the core CSS in your site stylesheet. Declare the `ui-sdk` layer first so the core styles take precedence over the UI SDK defaults.

```css
@layer ui-sdk, theme, base, components, utilities;
@import "@southneuhof/loom-m3-core/styles/core.css";
```

Use `@southneuhof/loom-m3-core/styles/tailwind.css` if your site uses Tailwind.

Static components render HTML and CSS. Interactive components register the UI SDK elements they use. For example, put `MenuTrigger` and `MenuContent` inside `Menu`, then put `MenuItem` inside `MenuContent`. Listen for the UI SDK DOM events on the element that owns the behavior.

Run `pnpm --filter @southneuhof/loom-m3-astro test:browser` with Playwright Chromium installed to build and verify the Astro fixtures.
