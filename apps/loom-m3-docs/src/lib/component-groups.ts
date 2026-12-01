import { componentPages } from './component-index'

export const docsLinks = [
  { href: '/', title: 'Overview', icon: 'M3 10.5 12 3l9 7.5V21H3zm6 10.5v-7h6v7' },
  { href: '/installation/', title: 'Installation', icon: 'M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5' },
  { href: '/theming/', title: 'Theming', icon: 'M12 3a9 9 0 1 0 0 18h1a1.5 1.5 0 0 0 0-3 1.5 1.5 0 0 1 0-3h3a5 5 0 0 0 5-5c0-4-4-7-9-7ZM7.5 11h.01M10 7h.01m4 0h.01m3 3h.01' },
  { href: '/shape-library/', title: 'Shape library', icon: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z' },
  { href: '/components/', title: 'Components', icon: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z' },
]

export const articleLinks = [
  ...docsLinks.filter(({ href }) => href !== '/components/'),
  ...componentPages.map(({ name, title }) => ({ href: '/components/' + name + '/', title })),
]

const categories = [
  { id: 'actions', title: 'Actions', names: ['button', 'icon-button', 'fab', 'button-group', 'split-button', 'fab-menu'] },
  { id: 'containment', title: 'Containment', names: ['accordion', 'card', 'carousel', 'dialog', 'divider', 'list-item', 'popover', 'sheet', 'tooltip'] },
  { id: 'communication', title: 'Communication', names: ['badge', 'loading-indicator', 'progress', 'skeleton', 'snackbar'] },
  { id: 'navigation', title: 'Navigation', names: ['app-bar', 'context-menu', 'menu', 'navigation-bar', 'navigation-rail', 'tabs', 'toolbar'] },
  { id: 'selection', title: 'Selection', names: ['checkbox', 'chip', 'combobox', 'radio-group', 'select', 'slider', 'switch'] },
  { id: 'date-time', title: 'Date and time', names: ['date-picker', 'time-picker'] },
  { id: 'text-input', title: 'Text input', names: ['search-bar', 'search-view', 'text-field', 'textarea'] },
]
const pages = new Map(componentPages.map(component => [component.name, component]))
export const componentGroups = categories.map(({ id, title, names }) => ({
  id,
  title,
  components: names.flatMap(name => {
    const component = pages.get(name)
    return component ? [component] : []
  }),
})).filter(group => group.components.length)
const assigned = new Set(categories.flatMap(category => category.names))
const other = componentPages.filter(component => !assigned.has(component.name))
if (other.length) componentGroups.push({ id: 'other', title: 'Other components', components: other })
