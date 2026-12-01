import { useState } from 'react'
import {
  Chip,
  ChipGroup,
  Combobox,
  ComboboxAnchor,
  ComboboxCancel,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxTrigger,
  type ComboboxItemProps,
} from '@southneuhof/loom-m3-react'

export default function ComboboxDemo() {
  const cities = ['Barcelona', 'Berlin', 'Copenhagen', 'Lisbon', 'Oslo', 'Stockholm']
  const [selectedCities, setSelectedCities] = useState<string[]>(['Berlin'])

  function updateCities(value: ComboboxItemProps['value'] | ComboboxItemProps['value'][]) {
    if (Array.isArray(value)) setSelectedCities(value.filter(city => typeof city === 'string'))
  }

  return (
    <div className="grid items-start gap-6 sm:grid-cols-2">
      <div className="grid gap-2">
        <label htmlFor="office-search" className="m3-label-large">
          Search for an office
        </label>
        <Combobox>
          <ComboboxAnchor>
            <ComboboxInput id="office-search" placeholder="Search cities" />
            <ComboboxCancel />
            <ComboboxTrigger />
          </ComboboxAnchor>
          <ComboboxContent align="start" sideOffset={4}>
            <ComboboxEmpty>No matching cities</ComboboxEmpty>
            {cities.map(city => (
              <ComboboxItem key={city} value={city}>
                {city}
              </ComboboxItem>
            ))}
          </ComboboxContent>
        </Combobox>
      </div>
      <div className="grid gap-2">
        <label htmlFor="city-search" className="m3-label-large">
          Search for multiple cities
        </label>
        <Combobox modelValue={selectedCities} multiple onValueChange={updateCities}>
          <ComboboxAnchor variant="filled">
            <ComboboxInput id="city-search" placeholder="Add cities" />
            <ComboboxCancel />
            <ComboboxTrigger />
          </ComboboxAnchor>
          <ComboboxContent align="start" sideOffset={4}>
            <ComboboxEmpty>No matching cities</ComboboxEmpty>
            {cities.map(city => (
              <ComboboxItem key={city} value={city}>
                {city}
              </ComboboxItem>
            ))}
          </ComboboxContent>
        </Combobox>
        {selectedCities.length > 0 && (
          <ChipGroup aria-label="Selected cities" className="gap-y-4 pt-2">
            {selectedCities.map(city => (
              <Chip
                key={city}
                variant="input"
                removable
                onRemove={() => setSelectedCities(selectedCities.filter(name => name !== city))}
              >
                {city}
              </Chip>
            ))}
          </ChipGroup>
        )}
      </div>
    </div>
  )
}
