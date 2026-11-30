import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button, Checkbox, DateRangePicker, RadioGroup, RadioGroupItem,
  Select, SelectContent, SelectItem, SelectTrigger, Slider, Switch, TextField, TimePicker,
} from '@southneuhof/loom-m3-react'
import '@southneuhof/loom-m3-core/styles/core.css'

const mount = document.getElementById('app')
if (!mount) throw new Error('Missing form mount point')

function FormFixture() {
  const [quota, setQuota] = useState([4])
  const [start, setStart] = useState('09:15:30')
  return (
    <form method="get" aria-label="Project settings">
      <TextField name="project" label="Project name" defaultValue="Old project" required />
      <Checkbox aria-label="Accept terms" name="accepted" value="yes" required />
      <Checkbox aria-label="Unavailable option" name="unavailable" value="include" checked disabled />
      <Switch aria-label="Send digest" name="digest" value="weekly" />
      <RadioGroup aria-label="Delivery" name="delivery" defaultValue="standard">
        <RadioGroupItem value="standard" aria-label="Standard" />
        <RadioGroupItem value="express" aria-label="Express" />
      </RadioGroup>
      <Select name="office" defaultValue="oslo">
        <SelectTrigger aria-label="Office" />
        <SelectContent>
          <SelectItem value="oslo">Oslo</SelectItem>
          <SelectItem value="berlin">Berlin</SelectItem>
        </SelectContent>
      </Select>
      <Slider name="quota" modelValue={quota} onValueChange={setQuota} min={0} max={10} ariaLabel="Quota" />
      <DateRangePicker name="visit" label="Visit dates" modelValue={['2026-11-12', '2026-11-18']} mode="docked" />
      <TimePicker name="start" label="Start time" modelValue={start} onValueChange={setStart} hourCycle={24} mode="input" />
      <Button type="submit">Submit settings</Button>
    </form>
  )
}

createRoot(mount).render(<FormFixture />)
