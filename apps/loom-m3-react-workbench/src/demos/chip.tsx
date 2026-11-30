import { useState } from 'react'
import { Chip, ChipGroup } from '@southneuhof/loom-m3-react'

export default function ChipDemo() {
  const [singleFilter, setSingleFilter] = useState<string | string[] | undefined>('All')
  const [multiFilter, setMultiFilter] = useState<string | string[] | undefined>(['Available'])
  const [guests, setGuests] = useState(['Avery', 'Sam'])

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div className="grid content-start gap-3">
        <h4 className="m3-title-medium">Actions and suggestions</h4>
        <ChipGroup aria-label="Actions and suggestions">
          <Chip>Open calendar</Chip>
          <Chip variant="suggestion" elevated>
            Try a different date
          </Chip>
        </ChipGroup>
      </div>
      <div className="grid content-start gap-3">
        <h4 className="m3-title-medium">Single filter</h4>
        <ChipGroup
          modelValue={singleFilter}
          onValueChange={setSingleFilter}
          selection="single"
          aria-label="File type"
        >
          {['All', 'Images', 'Videos'].map(filter => (
            <Chip key={filter} variant="filter" value={filter}>
              {filter}
            </Chip>
          ))}
        </ChipGroup>
      </div>
      <div className="grid content-start gap-3">
        <h4 className="m3-title-medium">Multiple filters</h4>
        <ChipGroup
          modelValue={multiFilter}
          onValueChange={setMultiFilter}
          selection="multiple"
          aria-label="Stock filters"
        >
          {['Available', 'On sale', 'Local'].map(filter => (
            <Chip key={filter} variant="filter" value={filter}>
              {filter}
            </Chip>
          ))}
        </ChipGroup>
      </div>
      <div className="grid content-start gap-3">
        <h4 className="m3-title-medium">Removable inputs</h4>
        <ChipGroup aria-label="Guests">
          {guests.map(guest => (
            <Chip
              key={guest}
              variant="input"
              removable
              onRemove={() => setGuests(guests.filter(name => name !== guest))}
            >
              {guest}
            </Chip>
          ))}
        </ChipGroup>
        {guests.length < 2 && (
          <button
            type="button"
            className="w-fit text-primary m3-label-large m3-focus-ring"
            onClick={() => setGuests(['Avery', 'Sam'])}
          >
            {' '}
            Restore guests{' '}
          </button>
        )}
      </div>
    </div>
  )
}
