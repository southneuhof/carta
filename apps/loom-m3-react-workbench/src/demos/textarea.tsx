import { Textarea } from '@southneuhof/loom-m3-react'

export default function TextareaDemo() {
  return (
    <div className="grid items-start gap-6 sm:grid-cols-2">
      <Textarea label="Description" maxLength={180} showCounter />
      <Textarea
        variant="filled"
        label="Notes"
        supportingText="The field grows as you add lines."
        autoResize
      />
    </div>
  )
}
