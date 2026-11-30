import { useState } from 'react'
import { Button, SearchView } from '@southneuhof/loom-m3-react'
import './search-view.css'

export default function SearchViewDemo() {
  const trails = ['Lakeside trail', 'Pine forest walk', 'North ridge loop', 'Meadow path']
  const [dockedQuery, setDockedQuery] = useState('')
  const [fullScreenQuery, setFullScreenQuery] = useState('')
  const dockedResults = findTrails(dockedQuery)
  const fullScreenResults = findTrails(fullScreenQuery)

  function findTrails(query: string) {
    return trails.filter(trail => trail.toLowerCase().includes(query.toLowerCase().trim()))
  }

  return (
    <div className="grid justify-items-start gap-3 sm:grid-cols-[minmax(0,18rem)_auto] sm:items-center">
      <SearchView
        modelValue={dockedQuery}
        onValueChange={setDockedQuery}
        triggerLabel="Docked search"
        ariaLabel="Find trails"
        placeholder="Find a trail"
      >
        {dockedResults.length > 0 ? (
          <ul className="search-trails" aria-label="Trails">
            {dockedResults.map(trail => (
              <li key={trail}>{trail}</li>
            ))}
          </ul>
        ) : (
          <p className="search-trails">No trails found.</p>
        )}
      </SearchView>
      <SearchView
        modelValue={fullScreenQuery}
        onValueChange={setFullScreenQuery}
        variant="full-screen"
        ariaLabel="Find trails"
        placeholder="Find a trail"
        trigger={<Button variant="tonal">Full-screen search</Button>}
      >
        {fullScreenResults.length > 0 ? (
          <ul className="search-trails" aria-label="Trails">
            {fullScreenResults.map(trail => (
              <li key={trail}>{trail}</li>
            ))}
          </ul>
        ) : (
          <p className="search-trails">No trails found.</p>
        )}
      </SearchView>
    </div>
  )
}
