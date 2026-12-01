import { Button, Tooltip, TooltipContent, TooltipTrigger } from '@southneuhof/loom-m3-react'

export default function TooltipDemo({ asContents = false }: { asContents?: boolean } = {}) {
  return (
    <div className={asContents ? 'contents' : 'flex flex-wrap items-center gap-3'}>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <Button variant="text">Plain tooltip</Button>
        </TooltipTrigger>
        <TooltipContent>Copy the project link</TooltipContent>
      </Tooltip>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <Button variant="text">Rich tooltip</Button>
        </TooltipTrigger>
        <TooltipContent variant="rich" title="Link access">
          {' '}
          Only project members can open this link.{' '}
        </TooltipContent>
      </Tooltip>
    </div>
  )
}
