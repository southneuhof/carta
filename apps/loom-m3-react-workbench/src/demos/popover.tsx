import { Button, Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@southneuhof/loom-m3-react'

export default function PopoverDemo() {
  return (
    <Popover>
      <PopoverTrigger asChild><Button variant="tonal">Project details</Button></PopoverTrigger>
      <PopoverContent align="start" className="grid w-64 gap-3 m3-body-medium" aria-label="Project details">
        <p>Project Atlas</p>
        <p className="text-on-surface-variant">Access is limited to project members.</p>
        <PopoverClose asChild>
          <Button variant="text" className="justify-self-start">Close</Button>
        </PopoverClose>
      </PopoverContent>
    </Popover>
  )
}
