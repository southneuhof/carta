# Loom M3 React

Loom M3 React uses React 19.1 or later in the React 19 series. Loom M3 Core provides its styles and motion. Interactive components register the UI SDK custom elements and browser bindings they use.

Declare the layer order and import Core in your app stylesheet. Import that stylesheet once at your app entry.

```css
@layer ui-sdk, theme, base, components, utilities;
@import "@southneuhof/loom-m3-core/styles/core.css";
```

Use `@southneuhof/loom-m3-core/styles/tailwind.css` in place of `core.css` if your app uses Tailwind CSS v4.

Import components by name from [the package entry](src/index.ts).

```tsx
import { Button } from '@southneuhof/loom-m3-react'

export function SaveButton({ onSave }: { onSave: () => void }) {
  return <Button onClick={onSave}>Save</Button>
}
```

Use React children for the main content and named React node props for optional content such as `leading` and `trailing`. Components that expose selection or open state accept an initial value or a controlled value with a change handler.

Run these commands from the repository root.

```sh
pnpm dev:m3:react
pnpm check:loom-m3-react-parity
pnpm --filter @southneuhof/loom-m3-react-workbench test:browser
```

The parity check renders the React variants on the server and checks their public exports against Vue and Astro. The browser suite serves the production workbench and verifies interaction, motion, and native form submission.
