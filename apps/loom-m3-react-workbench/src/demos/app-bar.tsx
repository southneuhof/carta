import { useState } from 'react'
import { AppBar, IconButton, SearchView } from '@southneuhof/loom-m3-react'
import { cn, type AppBarVariant } from '@southneuhof/loom-m3-core'
import './app-bar.css'

export default function AppBarDemo() {
  const bars: { label: string; variant: AppBarVariant; title: string; subtitle?: string }[] = [
    { label: 'Small', variant: 'small', title: 'Trail guide' },
    { label: 'Center aligned', variant: 'center-aligned', title: 'Trail guide' },
    {
      label: 'Medium flexible',
      variant: 'medium-flexible',
      title: 'Lakeside trail',
      subtitle: '6 km · Easy',
    },
    { label: 'Large flexible', variant: 'large-flexible', title: 'Ridge loop', subtitle: '12 km · Moderate' },
    { label: 'Search', variant: 'search', title: 'Trail guide' },
  ]

  const stops = ['Pine footbridge', 'North shore', 'Meadow lookout']
  const [query, setQuery] = useState('')
  const results = stops.filter(stop => stop.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <div id="trail-guide" className="grid gap-5">
      {bars.map(({ label, variant, title, subtitle }) => (
        <section key={variant} className="grid min-w-0 gap-2">
          <h4 className="m3-label-large">{label}</h4>
          <div
            className={cn('app-bar-sample', subtitle && 'app-bar-sample-scroll')}
            tabIndex={subtitle ? 0 : undefined}
            aria-label={subtitle ? title : undefined}
            role={subtitle ? 'region' : undefined}
          >
            <AppBar
              variant={variant}
              title={title}
              subtitle={subtitle}
              navigation={variant !== 'search' && (
                <IconButton as="a" href="#trail-guide" ariaLabel="Trail guide examples">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path
                      d="m12 5-7 7 7 7M5 12h14"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </IconButton>
              )}
              search={
                variant === 'search' ? (
                  <SearchView
                    placeholder="Find a trail"
                    ariaLabel="Find a trail"
                    modelValue={query}
                    onValueChange={setQuery}
                  >
                    {results.length > 0 ? (
                      <ul className="trail-results">
                        {results.map(stop => <li key={stop}>{stop}</li>)}
                      </ul>
                    ) : (
                      <p className="trail-results">No trails found.</p>
                    )}
                  </SearchView>
                ) : undefined
              }
              actions={
                !(variant === 'search') ? (
                  <>
                    <IconButton
                      ariaLabel="Save trail"
                      toggle
                      selectedIcon={
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M7 4h10v16l-5-4-5 4z" />
                        </svg>
                      }
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M7 4h10v16l-5-4-5 4z"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </IconButton>
                    {variant === 'center-aligned' && (
                      <IconButton ariaLabel="Pin trail" toggle>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 10a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
                        </svg>
                      </IconButton>
                    )}
                  </>
                ) : undefined
              }
            />
            {subtitle && (
              <ol className="trail-stops">
                {stops.map(stop => (
                  <li key={stop}>{stop}</li>
                ))}
              </ol>
            )}
          </div>
        </section>
      ))}
    </div>
  )
}
