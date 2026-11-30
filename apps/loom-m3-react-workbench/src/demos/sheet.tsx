import {
  Button,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@southneuhof/loom-m3-react'

export default function SheetDemo({ asContents = false }: { asContents?: boolean } = {}) {
  const sheetSides = ['left', 'right', 'bottom'] as const

  return (
    <div className={asContents ? 'contents' : 'flex flex-wrap items-center gap-3'}>
      {sheetSides.map(side => (
        <Sheet key={side}>
          <SheetTrigger asChild>
            <Button variant="outlined" className="capitalize">
              {side} sheet
            </Button>
          </SheetTrigger>
          <SheetContent side={side}>
            <SheetHeader className="pe-16">
              <SheetTitle>Filters</SheetTitle>
              <SheetDescription>Choose which items appear in the list.</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-3 overflow-auto px-6 py-4 m3-body-medium">
              <label className="flex items-center gap-3">
                <input type="checkbox" defaultChecked className="accent-primary" />
                Open items
              </label>
              <label className="flex items-center gap-3">
                <input type="checkbox" className="accent-primary" />
                Completed items
              </label>
            </div>
            <SheetFooter>
              <SheetClose asChild>
                <Button>Done</Button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ))}
    </div>
  )
}
