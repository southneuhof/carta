import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@southneuhof/loom-m3-react'
import { cn } from '@southneuhof/loom-m3-core'

export default function DialogDemo({ asContents = false }: { asContents?: boolean } = {}) {
  const dialogVariants = ['basic', 'fullscreen'] as const

  return (
    <div className={asContents ? 'contents' : 'flex flex-wrap items-center gap-3'}>
      {dialogVariants.map(variant => (
        <Dialog key={variant}>
          <DialogTrigger asChild>
            <Button variant="tonal" className="capitalize">{variant} dialog</Button>
          </DialogTrigger>
          <DialogContent variant={variant} showClose className={cn(variant === 'fullscreen' && 'gap-4 p-6')}>
            <DialogHeader>
              <DialogTitle>{variant === 'basic' ? 'Review changes' : 'Project settings'}</DialogTitle>
              <DialogDescription>
                {variant === 'basic'
                  ? 'Your draft has changes ready for review.'
                  : 'Manage settings for this project.'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild><Button>Done</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  )
}
