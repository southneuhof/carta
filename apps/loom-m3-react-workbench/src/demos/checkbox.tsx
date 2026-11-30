import { useState } from 'react'
import { Checkbox } from '@southneuhof/loom-m3-react'

export default function CheckboxDemo() {
  const [shared, setShared] = useState<boolean | 'indeterminate'>('indeterminate')

  return (
    <div className="grid justify-items-start gap-2">
      <h4 className="m3-title-medium">Checkboxes</h4>
      <Checkbox label="Include files" defaultChecked />
      <Checkbox checked={shared} onCheckedChange={setShared} label="Shared folders" />
      <Checkbox label="Accept terms" error required />
      <Checkbox label="Archived files" disabled />
    </div>
  )
}
