import { Switch } from '@southneuhof/loom-m3-react'

export default function SwitchDemo() {
  return (
    <div className="grid justify-items-start gap-4">
      <h4 className="m3-title-medium">Switches</h4>
      <Switch label="Notifications" />
      <Switch label="Sync automatically" showIcons />
      <Switch label="Offline mode" disabled />
    </div>
  )
}
