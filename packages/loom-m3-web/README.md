# Loom M3 Web

Loom M3 Web provides Material 3 components as light DOM custom elements. See the [API catalog](CATALOG.md) for tags, attributes, properties, events, and slots.

## Load the styles

Use a bundler that resolves package imports.

```css
@import '@southneuhof/loom-m3-core/styles/core.css';
@import '@southneuhof/loom-m3-web/styles.css';
```

## Register the elements

Call `defineAll()` in the browser to register all components.

```js
import { defineAll } from '@southneuhof/loom-m3-web';

defineAll();
```

For a single family, import its registration function from its package subpath.

```js
import { defineToolbar } from '@southneuhof/loom-m3-web/toolbar';

defineToolbar();
```

You can also register all components with a side-effect import. Use a bundler or an import map to resolve the package specifier in HTML.

```html
<script type="module">
  import '@southneuhof/loom-m3-web/define'
</script>

<loom-toolbar aria-label="Editor actions">
  <loom-toolbar-button>Undo</loom-toolbar-button>
  <loom-toolbar-button>Redo</loom-toolbar-button>
</loom-toolbar>
```

Use `slot="name"` on children to fill named slots. Set attributes in HTML or use the element properties from JavaScript. Listen for component events with `addEventListener()`.

The package also exports the browser bindings used by Loom M3 Astro.
