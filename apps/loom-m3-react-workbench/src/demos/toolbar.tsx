import { Button, Fab, Toolbar, ToolbarButton } from '@southneuhof/loom-m3-react'

export default function ToolbarDemo() {
  return (
    <div className="grid justify-items-start gap-6">
      <Toolbar aria-label="Edit selection">
        <ToolbarButton asChild>
          <Button variant="text">Cut</Button>
        </ToolbarButton>
        <ToolbarButton asChild>
          <Button variant="text">Copy</Button>
        </ToolbarButton>
        <ToolbarButton asChild>
          <Button variant="text">Paste</Button>
        </ToolbarButton>
      </Toolbar>
      <Toolbar variant="docked" color="vibrant" aria-label="Review changes">
        <ToolbarButton asChild>
          <Button variant="text">Previous</Button>
        </ToolbarButton>
        <ToolbarButton asChild>
          <Button variant="filled">Next</Button>
        </ToolbarButton>
      </Toolbar>
      <Toolbar
        color="vibrant"
        aria-label="Manage files"
        action={
          <Fab
            size="sm"
            color="solid-primary"
            ariaLabel="Create file"
            icon={
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z" />
              </svg>
            }
          />
        }
      >
        <ToolbarButton asChild>
          <Button variant="text">Sort</Button>
        </ToolbarButton>
        <ToolbarButton asChild>
          <Button variant="text">Filter</Button>
        </ToolbarButton>
      </Toolbar>
    </div>
  )
}
