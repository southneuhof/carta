import { Card } from '@southneuhof/loom-m3-react'

export default function CardDemo() {
  const cardVariants = ['elevated', 'filled', 'outlined'] as const

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cardVariants.map(variant => (
        <Card
          key={variant}
          variant={variant}
          as="article"
          className="min-h-28 justify-between gap-4 p-4"
          header={<h4 className="m3-title-medium capitalize">{variant}</h4>}
          footer={<p className="m3-body-medium text-on-surface-variant">Project notes</p>}
        />
      ))}
    </div>
  )
}
