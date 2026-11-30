import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@southneuhof/loom-m3-react'

export default function PopoverDemo() {
  return (
    <Popover>
      <PopoverTrigger variant="tonal">Project details</PopoverTrigger>
      <PopoverContent align="start" className="grid w-64 gap-3 m3-body-medium" aria-label="Project details">
        <p>Project Atlas</p>
        <p className="text-on-surface-variant">Access is limited to project members.</p>
        <PopoverClose variant="text" className="justify-self-start">
          Close
        </PopoverClose>
      </PopoverContent>
    </Popover>
  )
}
