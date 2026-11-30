import { useState } from 'react'
import { Button, type ButtonProps } from '@southneuhof/loom-m3-react'

export default function ButtonDemo() {
  const buttonVariants = [
    'elevated',
    'filled',
    'tonal',
    'outlined',
    'text',
  ] as const satisfies readonly ButtonProps['variant'][]
  const buttonSizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
  const [pinned, setPinned] = useState(false)
  const [saved, setSaved] = useState(false)

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-center gap-4">
        {buttonVariants.map(variant => (
          <Button key={variant} variant={variant} className="capitalize">
            {variant}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4">
        {buttonSizes.map(size => (
          <Button key={size} size={size} variant="tonal" className="uppercase">
            {size}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button
          selected={pinned}
          onSelectedChange={setPinned}
          toggle
          leading={
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="m16 9 3 3v2h-6v7l-1 1-1-1v-7H5v-2l3-3V4H6V2h12v2h-2z" />
            </svg>
          }
        >
          {' '}
          Pin{' '}
        </Button>
        <Button
          selected={saved}
          onSelectedChange={setSaved}
          variant="outlined"
          shape="square"
          toggle
          trailing={
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="m9 16.17-4.17-4.17-1.42 1.41L9 19 21 7l-1.41-1.41z" />
            </svg>
          }
        >
          {' '}
          Save{' '}
        </Button>
        <Button disabled>Disabled</Button>
        <Button variant="outlined" disabled>
          Disabled outline
        </Button>
      </div>
    </div>
  )
}
