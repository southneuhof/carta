import { useState } from 'react'
import SearchViewDemo from '../demos/search-view'
import AppBarDemo from '../demos/app-bar'
import ContextMenuDemo from '../demos/context-menu'
import MenuDemo from '../demos/menu'
import NavigationBarDemo from '../demos/navigation-bar'
import NavigationRailDemo from '../demos/navigation-rail'
import SearchBarDemo from '../demos/search-bar'
import TabsDemo from '../demos/tabs'
import ToolbarDemo from '../demos/toolbar'

export default function NavigationSection() {
  const [menuAction, setMenuAction] = useState('')
  const [destination, setDestination] = useState('Overview')

  return (
    <section id="navigation" aria-labelledby="navigation-title" className="grid gap-5 pb-12">
      <h2 id="navigation-title" className="m3-headline-large-emphasized mb-1">
        Navigation
      </h2>
      <section className="component-panel" aria-labelledby="tabs-title">
        <h3 id="tabs-title" className="m3-title-large-emphasized">
          Tabs
        </h3>
        <TabsDemo />
      </section>
      <section className="component-panel" aria-labelledby="menus-title">
        <h3 id="menus-title" className="m3-title-large-emphasized">
          Menus
        </h3>
        <MenuDemo modelValue={menuAction} onValueChange={setMenuAction} hideOutput />
        <ContextMenuDemo modelValue={menuAction} onValueChange={setMenuAction} hideOutput />
        {menuAction && (
          <output className="m3-body-medium text-on-surface-variant">Selected {menuAction}</output>
        )}
      </section>
      <section className="component-panel" aria-labelledby="toolbar-title">
        <h3 id="toolbar-title" className="m3-title-large-emphasized">
          Toolbars
        </h3>
        <ToolbarDemo />
      </section>
      <section className="component-panel" aria-labelledby="navigation-rail-title">
        <h3 id="navigation-rail-title" className="m3-title-large-emphasized">
          Navigation rail
        </h3>
        <NavigationRailDemo modelValue={destination} onValueChange={setDestination} />
      </section>
      <section className="component-panel" aria-labelledby="navigation-bar-title">
        <h3 id="navigation-bar-title" className="m3-title-large-emphasized">
          Navigation bar
        </h3>
        <NavigationBarDemo modelValue={destination} onValueChange={setDestination} />
      </section>
      <section className="component-panel" aria-labelledby="search-bar-title">
        <h3 id="search-bar-title" className="m3-title-large-emphasized">
          Search bar
        </h3>
        <SearchBarDemo />
      </section>
      <section className="component-panel" aria-labelledby="app-bar-title">
        <h3 id="app-bar-title" className="m3-title-large-emphasized">
          App bars
        </h3>
        <AppBarDemo />
      </section>
      <section className="component-panel" aria-labelledby="search-view-title">
        <h3 id="search-view-title" className="m3-title-large-emphasized">
          Search views
        </h3>
        <SearchViewDemo />
      </section>
    </section>
  )
}
