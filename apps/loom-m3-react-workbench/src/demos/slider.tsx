import { Fragment } from 'react'
import { Slider } from '@southneuhof/loom-m3-react'
import type { ActionSize } from '@southneuhof/loom-m3-core'

export default function SliderDemo() {
  const sizes: ActionSize[] = ['xs', 'sm', 'md', 'lg', 'xl']

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div className="grid gap-3">
        <h4 className="m3-title-medium">Volume</h4>
        <Slider defaultValue={[4]} max={10} showStops ariaLabel="Volume" />
      </div>
      <div className="grid gap-3">
        <h4 className="m3-title-medium">Price range</h4>
        <Slider defaultValue={[20, 75]} step={5} showStops ariaLabel="Price" />
      </div>
      <div className="grid content-start gap-3">
        <h4 className="m3-title-medium">Audio balance</h4>
        <Slider
          defaultValue={[-25]}
          centered
          min={-100}
          max={100}
          step={25}
          showStops
          ariaLabel="Audio balance"
        />
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1">
        {sizes.map(size => (
          <Fragment key={size}>
            <span className="m3-label-large uppercase">{size}</span>
            <Slider
              defaultValue={[65]}
              size={size}
              ariaLabel={`Volume, ${size}`}
              insetIcon={
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z" />
                </svg>
              }
            />
          </Fragment>
        ))}
      </div>
    </div>
  )
}
