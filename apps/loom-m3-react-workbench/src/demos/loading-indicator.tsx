import { LoadingIndicator } from '@southneuhof/loom-m3-react'

export default function LoadingIndicatorDemo() {
  const sizes = ['sm', 'md', 'lg'] as const

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div className="grid gap-3">
        <h4 className="m3-title-medium">Uncontained</h4>
        <div className="flex items-center gap-4">
          {sizes.map(size => (
            <LoadingIndicator key={size} size={size} label={`Loading, ${size}`} />
          ))}
        </div>
      </div>
      <div className="grid gap-3">
        <h4 className="m3-title-medium">Contained</h4>
        <div className="flex items-center gap-4">
          {sizes.map(size => (
            <LoadingIndicator key={size} size={size} contained label={`Contained loading, ${size}`} />
          ))}
        </div>
      </div>
    </div>
  )
}
