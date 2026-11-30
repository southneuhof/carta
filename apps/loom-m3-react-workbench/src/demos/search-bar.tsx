import { useState } from 'react'
import { SearchBar } from '@southneuhof/loom-m3-react'

export default function SearchBarDemo() {
  const [search, setSearch] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')

  return (
    <>
      <SearchBar
        modelValue={search}
        onValueChange={setSearch}
        ariaLabel="Search project files"
        placeholder="Search project files"
        clearable
        className="max-w-120"
        onSubmit={setSubmittedSearch}
        onClear={() => setSubmittedSearch('')}
      />
      {submittedSearch && <output className="m3-body-medium">Search for “{submittedSearch}”</output>}
    </>
  )
}
