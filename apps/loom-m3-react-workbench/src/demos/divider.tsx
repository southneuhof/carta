import { Divider } from '@southneuhof/loom-m3-react'

export default function DividerDemo() {
  return (
    <div className="grid gap-4 m3-body-medium">
      <div className="grid gap-3">
        <span>Inbox</span>
        <Divider />
        <span>Project updates</span>
      </div>
      <div className="flex gap-3">
        <span>Open items</span>
        <Divider orientation="vertical" />
        <span>Completed items</span>
      </div>
    </div>
  )
}
