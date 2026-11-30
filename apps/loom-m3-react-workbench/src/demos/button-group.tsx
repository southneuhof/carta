import { useState } from 'react'
import { ButtonGroup, ButtonGroupItem } from '@southneuhof/loom-m3-react'
import './button-group.css'

export default function ButtonGroupDemo() {
  const sizes = ['xs', 'sm', 'md'] as const
  const periods = ['Day', 'Week', 'Month']
  const emphasis = ['Bold', 'Italic', 'Underline']
  const [standardSingle, setStandardSingle] = useState<string | string[] | undefined>('Week')
  const [standardMultiple, setStandardMultiple] = useState<string | string[] | undefined>(['Bold'])
  const [connectedSingle, setConnectedSingle] = useState<
    Record<(typeof sizes)[number], string | string[] | undefined>
  >({
    xs: 'Day',
    sm: 'Week',
    md: 'Month',
  })
  const [connectedMultiple, setConnectedMultiple] = useState<
    Record<(typeof sizes)[number], string | string[] | undefined>
  >({
    xs: ['Bold'],
    sm: ['Italic'],
    md: ['Underline'],
  })
  const [actionCount, setActionCount] = useState(0)
  const [lastAction, setLastAction] = useState('')

  function recordAction(action: string) {
    setActionCount(value => value + 1)
    setLastAction(action)
  }

  return (
    <div className="grid gap-6">
      <div className="group-samples">
        <div className="grid justify-items-start gap-3">
          <h3 className="m3-title-medium">Single select</h3>
          <span className="m3-label-medium text-on-surface-variant">Standard</span>
          <ButtonGroup
            modelValue={standardSingle}
            onValueChange={setStandardSingle}
            aria-label="Standard time range"
          >
            {periods.map(period => (
              <ButtonGroupItem key={period} value={period}>
                {period}
              </ButtonGroupItem>
            ))}
          </ButtonGroup>
          <span className="m3-label-medium text-on-surface-variant">Connected</span>
          {sizes.map(size => (
            <ButtonGroup
              key={size}
              modelValue={connectedSingle[size]}
              onValueChange={value => setConnectedSingle(current => ({ ...current, [size]: value }))}
              size={size}
              aria-label={`${size} connected time range`}
              variant="connected"
            >
              {periods.map(period => (
                <ButtonGroupItem key={period} value={period}>
                  {period}
                </ButtonGroupItem>
              ))}
            </ButtonGroup>
          ))}
        </div>
        <div className="grid justify-items-start gap-3">
          <h3 className="m3-title-medium">Multiple select</h3>
          <span className="m3-label-medium text-on-surface-variant">Standard</span>
          <ButtonGroup
            modelValue={standardMultiple}
            onValueChange={setStandardMultiple}
            type="multiple"
            aria-label="Standard text styles"
          >
            {emphasis.map(style => (
              <ButtonGroupItem key={style} value={style}>
                {style}
              </ButtonGroupItem>
            ))}
          </ButtonGroup>
          <span className="m3-label-medium text-on-surface-variant">Connected</span>
          {sizes.map(size => (
            <ButtonGroup
              key={size}
              modelValue={connectedMultiple[size]}
              onValueChange={value => setConnectedMultiple(current => ({ ...current, [size]: value }))}
              size={size}
              aria-label={`${size} connected text styles`}
              variant="connected"
              type="multiple"
            >
              {emphasis.map(style => (
                <ButtonGroupItem key={style} value={style}>
                  {style}
                </ButtonGroupItem>
              ))}
            </ButtonGroup>
          ))}
        </div>
      </div>
      <div className="grid justify-items-start gap-3">
        <h3 className="m3-title-medium">Actions only</h3>
        <ButtonGroup type="none" aria-label="History actions">
          {['Undo', 'Redo'].map(action => (
            <ButtonGroupItem key={action} onClick={() => recordAction(action)}>
              {action}
            </ButtonGroupItem>
          ))}
        </ButtonGroup>
        {lastAction && (
          <output className="m3-body-medium">
            {lastAction} · {actionCount}
          </output>
        )}
      </div>
    </div>
  )
}
