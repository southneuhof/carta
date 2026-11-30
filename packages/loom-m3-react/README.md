# Loom M3 React

Loom M3 React uses React 19, the shared Loom M3 styles, and the UI SDK browser controllers. Import the styles once at your application entry.

```tsx
import '@southneuhof/loom-m3-core/styles/core.css'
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
