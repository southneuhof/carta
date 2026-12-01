# Loom M3 for Astro

Use Astro 5 or 6. Import components by name from [the package entry](index.ts) or by path, such as `@southneuhof/loom-m3-astro/Button.astro`.

Load the core CSS in your site stylesheet. Declare the `ui-sdk` layer first so the core styles take precedence over the UI SDK defaults.

```css
@layer ui-sdk, theme, base, components, utilities;
@import "@southneuhof/loom-m3-core/styles/core.css";
```

Use `@southneuhof/loom-m3-core/styles/tailwind.css` in place of `core.css` if your site uses Tailwind CSS v4.

Static components render HTML and CSS. Interactive components load the UI SDK elements and Core browser bindings they use. You can use these components directly in Astro pages without a framework island. For example, put `MenuTrigger` and `MenuContent` inside `Menu`, then put `MenuItem` inside `MenuContent`. Listen for the UI SDK DOM events on the element that owns the behavior.

Run `pnpm --filter @southneuhof/loom-m3-astro test:browser` with Playwright Chromium installed to build and verify the Astro fixtures.
