import { useState } from 'react'
import { SplitButton, SplitButtonMenuItem, type SplitButtonProps } from '@southneuhof/loom-m3-react'

export default function SplitButtonDemo() {
  const variants = [
    'elevated',
    'filled',
    'tonal',
    'outlined',
  ] as const satisfies readonly SplitButtonProps['variant'][]
  const sizes = ['xs', 'sm', 'md'] as const
  const menuActions = ['Save a copy', 'Export as PDF', 'Download']
  const [saves, setSaves] = useState(0)
  const [lastMenuAction, setLastMenuAction] = useState('')

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-4">
        {variants.map(variant => (
          <SplitButton
            key={variant}
            variant={variant}
            menuAriaLabel={`More ${variant} save options`}
            className="capitalize"
            onClick={() => setSaves(value => value + 1)}
            menu={
              <>
                {menuActions.map(action => (
                  <SplitButtonMenuItem key={action} onSelect={() => setLastMenuAction(action)}>
                    {action}
                  </SplitButtonMenuItem>
                ))}
              </>
            }
          >
            {variant}{' '}
          </SplitButton>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {sizes.map(size => (
          <SplitButton
            key={size}
            size={size}
            menuAriaLabel={`More ${size} save options`}
            variant="tonal"
            onClick={() => setSaves(value => value + 1)}
            menu={
              <>
                {menuActions.map(action => (
                  <SplitButtonMenuItem key={action} onSelect={() => setLastMenuAction(action)}>
                    {action}
                  </SplitButtonMenuItem>
                ))}
              </>
            }
          >
            {' '}
            Save {size}{' '}
          </SplitButton>
        ))}
      </div>
      <output className="m3-body-medium">
        {`Saves ${saves}`}
        {lastMenuAction && <> · {lastMenuAction}</>}
      </output>
    </div>
  )
}
