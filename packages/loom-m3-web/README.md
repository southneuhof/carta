# Loom M3 Web

Loom M3 Web provides styles and browser bindings for custom elements. It uses Loom M3 Core for shared styles and helpers and `@ui-sdk/web` for interactive primitives. The Loom M3 Astro adapter uses these bindings for its interactive components.

Import `@southneuhof/loom-m3-web/styles.css` alongside the Core stylesheet. Import a binding from its feature path, such as `@southneuhof/loom-m3-web/time-picker`. Call its exported `define*()` or `install*()` function in the browser before use.
