import { RadioGroup, RadioGroupItem } from '@southneuhof/loom-m3-react'

export default function RadioGroupDemo() {
  return (
    <div className="grid gap-3">
      <h4 className="m3-title-medium">Radio buttons</h4>
      <RadioGroup aria-label="Delivery" defaultValue="standard">
        <RadioGroupItem value="standard" label="Standard delivery" />
        <RadioGroupItem value="express" label="Express delivery" />
      </RadioGroup>
      <RadioGroup
        aria-label="Billing period"
        orientation="horizontal"
        defaultValue="monthly"
        className="gap-2"
      >
        <RadioGroupItem value="monthly" label="Monthly" />
        <RadioGroupItem value="yearly" label="Yearly" />
      </RadioGroup>
    </div>
  )
}
