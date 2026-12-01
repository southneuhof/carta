import { useState } from 'react'
import { Button, DialogTrigger, TimePicker, TimePickerDialog } from '@southneuhof/loom-m3-react'

export default function TimePickerDemo() {
  const [dialTime, setDialTime] = useState<string | undefined>('14:30:15')

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] items-start gap-8">
      <div className="grid justify-items-start gap-3">
        <h4 className="m3-title-medium">Dial</h4>
        <TimePickerDialog
          modelValue={dialTime}
          onValueChange={setDialTime}
          hourCycle={24}
          trigger={<DialogTrigger asChild><Button variant="outlined">Choose time</Button></DialogTrigger>}
        />
        <output className="m3-body-medium tabular-nums" aria-label="Confirmed dial time">
          {dialTime}
        </output>
      </div>
      <div className="grid min-w-0 justify-items-start gap-3">
        <h4 className="m3-title-medium">Numeric input</h4>
        <TimePicker defaultValue="09:15:00" mode="input" hourCycle={24} />
      </div>
      <div className="grid min-w-0 justify-items-start gap-3">
        <h4 className="m3-title-medium">Scroll</h4>
        <TimePicker defaultValue="08:30:00" mode="scroll" hourCycle={12} />
      </div>
    </div>
  )
}
