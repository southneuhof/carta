import { Divider, Skeleton } from '@southneuhof/loom-m3-react'

export default function SkeletonDemo() {
  return (
    <div className="flex min-h-24 items-center gap-4 rounded-m3-md border border-outline-variant p-4">
      <Skeleton shape="full" className="size-12 shrink-0" />
      <Divider orientation="vertical" />
      <div className="grid w-full gap-3">
        <Skeleton shape="sm" className="h-5 w-3/5" />
        <Skeleton shape="xs" className="h-3 w-full" />
        <Skeleton shape="xs" className="h-3 w-4/5" />
      </div>
    </div>
  )
}
