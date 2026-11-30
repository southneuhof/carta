import { TextField } from '@southneuhof/loom-m3-react'

export default function TextFieldDemo() {
  return (
    <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2">
      <TextField
        label="Project name"
        supportingText="Appears on the project page."
        maxLength={32}
        showCounter
      />
      <TextField
        variant="filled"
        label="Email address"
        type="email"
        autoComplete="email"
        leading={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        }
        trailing={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 11v5m0-8v1" />
          </svg>
        }
      />
      <TextField label="Budget" prefix="$" suffix="USD" placeholder="0.00" inputMode="decimal" />
      <TextField label="Workspace URL" errorText="Enter a valid URL." defaultValue="workspace" />
      <TextField variant="filled" label="Workspace ID" defaultValue="WS-207" disabled />
    </div>
  )
}
