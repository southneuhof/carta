import { Badge } from '@southneuhof/loom-m3-react'

export default function BadgeDemo() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Badge count={8} aria-label="8 unread" />
      <Badge count={1000} />
      <Badge dot aria-label="Unread" />
    </div>
  )
}
