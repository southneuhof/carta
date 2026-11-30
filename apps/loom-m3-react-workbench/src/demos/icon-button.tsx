import { Fragment, useState } from 'react'
import { IconButton, type IconButtonProps } from '@southneuhof/loom-m3-react'

export default function IconButtonDemo() {
  const iconVariants = [
    'filled',
    'tonal',
    'outlined',
    'standard',
  ] as const satisfies readonly IconButtonProps['variant'][]
  const sizes = ['xs', 'sm', 'md'] as const
  const widths = ['narrow', 'default', 'wide'] as const
  const star = 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'
  const [favorite, setFavorite] = useState(false)

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-4">
        {iconVariants.map(variant => (
          <div key={variant} className="grid justify-items-center gap-2">
            <IconButton variant={variant} ariaLabel={`${variant} star`}>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d={star} />
              </svg>
            </IconButton>
            <span className="m3-label-medium capitalize">{variant}</span>
          </div>
        ))}
      </div>
      <div className="grid w-fit grid-cols-[auto_repeat(3,minmax(0,1fr))] items-center justify-items-center gap-3">
        <span />
        {widths.map(width => (
          <span key={width} className="m3-label-medium capitalize">
            {width}
          </span>
        ))}
        {sizes.map(size => (
          <Fragment key={size}>
            <span className="m3-label-medium uppercase">{size}</span>
            {widths.map(width => (
              <IconButton
                key={width}
                size={size}
                width={width}
                ariaLabel={`${size} ${width} add`}
                variant="tonal"
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z" />
                </svg>
              </IconButton>
            ))}
          </Fragment>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <IconButton
          selected={favorite}
          onSelectedChange={setFavorite}
          toggle
          shape="square"
          variant="filled"
          ariaLabel="Favorite"
          selectedIcon={
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d={star} />
            </svg>
          }
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <path d={star} />
          </svg>
        </IconButton>
        {iconVariants.map(variant => (
          <IconButton key={variant} variant={variant} ariaLabel={`Disabled ${variant} star`} disabled>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d={star} />
            </svg>
          </IconButton>
        ))}
      </div>
    </div>
  )
}
