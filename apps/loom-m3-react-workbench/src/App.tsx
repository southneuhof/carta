import { useEffect, useLayoutEffect, useState } from 'react'
import ActionsSection from './sections/ActionsSection'
import CommunicationSection from './sections/CommunicationSection'
import ContainmentSection from './sections/ContainmentSection'
import NavigationSection from './sections/NavigationSection'
import PickerSection from './sections/PickerSection'
import SelectionSection from './sections/SelectionSection'
import TokensSection from './sections/TokensSection'
import './workbench.css'

const themes = [
  { name: 'Light', value: 'light' },
  { name: 'Dark', value: 'dark' },
  { name: 'Light HC', value: 'light-hc' },
  { name: 'Dark HC', value: 'dark-hc' },
] as const

const typefaces = [
  { name: 'Roboto', family: 'Roboto, ui-sans-serif, system-ui, sans-serif' },
  { name: 'System UI', family: 'system-ui, sans-serif' },
  { name: 'Geist Sans', family: 'Geist, ui-sans-serif, system-ui, sans-serif' },
]

const sections = [
  { id: 'actions', name: 'Actions' },
  { id: 'containment', name: 'Containment' },
  { id: 'navigation', name: 'Navigation' },
  { id: 'selection', name: 'Selection' },
  { id: 'pickers', name: 'Pickers' },
  { id: 'communication', name: 'Communication' },
  { id: 'color', name: 'Color' },
  { id: 'typography', name: 'Typography' },
  { id: 'shape', name: 'Shape scale' },
  { id: 'shape-library', name: 'Shape library' },
  { id: 'elevation', name: 'Elevation' },
  { id: 'motion', name: 'Motion' },
  { id: 'states', name: 'State layers' },
]

const readSection = () => window.location.hash.slice(1) || 'actions'

function WorkbenchControls() {
  const [theme, setTheme] = useState<(typeof themes)[number]['value']>('light')
  const [font, setFont] = useState(typefaces[0].family)

  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.remove(...themes.map(({ value }) => value))
    root.classList.add(theme)
  }, [theme])

  useLayoutEffect(() => {
    const { style } = document.documentElement
    style.setProperty('--md-ref-typeface-brand', font)
    style.setProperty('--md-ref-typeface-plain', font)
  }, [font])

  return (
    <div className="workbench-controls">
      <div className="theme-switch" role="group" aria-label="Theme mode">
        {themes.map(({ name, value }) => (
          <button
            key={value}
            type="button"
            className="m3-label-large m3-focus-ring"
            aria-pressed={theme === value}
            onClick={() => setTheme(value)}
          >
            {name}
          </button>
        ))}
      </div>

      <label className="typeface-control m3-label-large">
        <span>Typeface</span>
        <select value={font} onChange={event => setFont(event.currentTarget.value)} className="m3-focus-ring">
          {typefaces.map(({ name, family }) => (
            <option key={name} value={family}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

function WorkbenchNavigation() {
  const [currentSection, setCurrentSection] = useState(readSection)

  useEffect(() => {
    const onHashChange = () => setCurrentSection(readSection())
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <nav className="workbench-nav" aria-label="Workbench sections">
      {sections.map(({ id, name }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={id === currentSection ? 'location' : undefined}
          className="m3-label-large m3-focus-ring"
        >
          {name}
        </a>
      ))}
    </nav>
  )
}

export default function App() {
  return (
    <>
      <header className="workbench-bar">
        <div className="workbench-name">
          <span className="workbench-mark" aria-hidden="true" />
          <span className="m3-title-large">Loom M3 Expressive</span>
        </div>
        <WorkbenchControls />
      </header>

      <div className="workbench-layout">
        <WorkbenchNavigation />
        <main className="workbench-main">
          <ActionsSection />
          <ContainmentSection />
          <NavigationSection />
          <SelectionSection />
          <PickerSection />
          <CommunicationSection />
          <TokensSection />
        </main>
      </div>
    </>
  )
}
