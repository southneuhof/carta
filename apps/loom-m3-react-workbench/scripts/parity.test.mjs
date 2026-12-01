import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const app = fileURLToPath(new URL('../', import.meta.url))
const root = resolve(app, '../..')
const manifest = JSON.parse(await readFile(resolve(root, 'packages/loom-m3-core/m3-manifest.json'), 'utf8'))
const vue = resolve(root, 'packages/loom-m3-vue/src/components')
const astro = resolve(root, 'packages/loom-m3-astro/index.ts')

async function baselineExports() {
  const index = await readFile(resolve(vue, '../index.ts'), 'utf8')
  const families = [...index.matchAll(/export \* from '\.\/components\/([^']+)'/g)]
  const barrels = await Promise.all(families.map(([, name]) => readFile(resolve(vue, name, 'index.ts'), 'utf8')))
  barrels.push(await readFile(astro, 'utf8'))
  return [...new Set(barrels.flatMap(source =>
    [...source.matchAll(/export\s+\{\s*default\s+as\s+(\w+)/g)].map(([, name]) => name),
  ))].sort()
}

function contract(ui, family, variant) {
  const node = (name, props, slot = family, attributes = {}, children) => ({
    render: h(ui[name], props, children), slot, attributes,
  })
  const base = {
    accordion: 'Accordion', badge: 'Badge', button: 'Button', card: 'Card',
    checkbox: 'Checkbox', chip: 'Chip', combobox: 'Combobox', 'context-menu': 'ContextMenu',
    'date-picker': 'DatePicker', dialog: 'Dialog', divider: 'Divider', 'fab-menu': 'FabMenu',
    'icon-button': 'IconButton', 'loading-indicator': 'LoadingIndicator', menu: 'Menu', popover: 'Popover',
    'radio-group': 'RadioGroup', 'search-bar': 'SearchBar', select: 'Select', sheet: 'Sheet',
    skeleton: 'Skeleton', slider: 'Slider', snackbar: 'Snackbar', 'split-button': 'SplitButton',
    switch: 'Switch', tabs: 'Tabs', 'text-field': 'TextField', textarea: 'Textarea',
    'time-picker': 'TimePicker', tooltip: 'Tooltip',
  }

  switch (family) {
    case 'app-bar': return node('AppBar', { variant }, family, { 'data-variant': variant })
    case 'badge': return node('Badge', { count: 2 })
    case 'button':
    case 'icon-button':
      return variant === 'client-toggle'
        ? node(base[family], { toggle: true, defaultSelected: true }, family, { 'aria-pressed': 'true' })
        : node(base[family], {})
    case 'button-group':
      return variant === 'selection-type'
        ? node('ButtonGroup', { type: 'multiple', defaultValue: ['first', 'second'] }, 'button-group-item',
          { id: 'second-toggle', 'aria-pressed': 'true' }, [
            h(ui.ButtonGroupItem, { key: 'first', value: 'first' }, 'First'),
            h(ui.ButtonGroupItem, { key: 'second', id: 'second-toggle', value: 'second' }, 'Second'),
          ])
        : node('ButtonGroup', { variant }, family, { 'data-variant': variant })
    case 'carousel': return node('Carousel', { layout: variant }, family, { 'data-layout': variant })
    case 'checkbox':
      return variant === 'error' ? node('Checkbox', { error: true }, family, { 'aria-invalid': 'true' }) : node('Checkbox')
    case 'chip':
      return variant === 'removable' ? node('Chip', { removable: true }, 'chip-remove') : node('Chip')
    case 'context-menu':
      return node('ContextMenu', {}, 'context-menu-trigger', { tabindex: '0' },
        h(ui.ContextMenuTrigger, { tabIndex: 0 }, 'Actions'))
    case 'dialog':
    case 'popover':
    case 'sheet': {
      const root = base[family]
      return node(root, {}, family + '-trigger', { 'aria-haspopup': 'dialog' }, h(ui[root + 'Trigger'], {}, 'Open'))
    }
    case 'date-picker':
      return variant === 'modal-input'
        ? node('DatePicker', { mode: 'modal-input' }, family, { 'data-mode': 'modal-input' })
        : node('DatePicker')
    case 'fab': {
      const color = variant.startsWith('solid-') ? variant.slice(6) : 'primary'
      return node('Fab', { color, extended: variant === 'extended' }, family,
        variant === 'extended' ? { 'data-extended': 'true' } : { 'data-color': color })
    }
    case 'list-item': return node('ListItem', { variant }, family, { 'data-variant': variant })
    case 'menu':
      return variant === 'submenus' ? node('Menu', {}, 'menu-sub-trigger', {}, h(ui.MenuSub, {},
        h(ui.MenuSubTrigger, {}, 'Options')))
        : node('Menu', {}, 'menu-trigger', { 'aria-haspopup': 'menu' }, h(ui.MenuTrigger, {}, 'Actions'))
    case 'navigation-bar':
      return node('NavigationBar', { itemLayout: variant === 'horizontal-medium' ? variant : 'vertical' },
        family, { 'data-item-layout': variant === 'horizontal-medium' ? variant : 'vertical' })
    case 'navigation-rail': {
      const modal = variant === 'modal-expanded'
      const expanded = variant !== 'collapsed'
      return node('NavigationRail', { modal, expanded }, family, {
        'data-expanded': String(expanded),
        ...(modal ? { 'data-modal': 'true' } : {}),
      })
    }
    case 'progress': {
      const circular = variant.startsWith('circular')
      const slot = circular ? 'circular-progress' : 'linear-progress'
      return node(circular ? 'CircularProgress' : 'LinearProgress', { value: 50, wavy: variant.endsWith('wavy') },
        slot, variant.endsWith('wavy') ? { 'data-wavy': 'true' } : {})
    }
    case 'radio-group':
      return variant === 'error' ? node('RadioGroup', {}, 'radio-group-item', { 'aria-invalid': 'true' }, h(ui.RadioGroupItem, { error: true, value: 'item' })) : node('RadioGroup')
    case 'search-view':
      return node('SearchView', { variant, defaultOpen: true }, family, { 'data-variant': variant })
    case 'select':
      return node('Select', {}, 'select-trigger', { role: 'combobox', 'aria-haspopup': 'listbox' },
        h(ui.SelectTrigger, { label: 'Office' }))
    case 'tooltip':
      return node('Tooltip', {}, 'tooltip-trigger', { type: 'button' }, h(ui.TooltipTrigger, {}, 'Help'))
    case 'slider':
      if (variant === 'centered') return node('Slider', { centered: true }, family, { 'data-centered': 'true' })
      if (variant === 'inset-icon') return node('Slider', { insetIcon: h('span', {}, 'Volume') }, 'slider-inset-icon')
      if (variant.startsWith('size-')) return node('Slider', { size: variant.slice(5) }, family, { 'data-size': variant.slice(5) })
      return node('Slider')
    case 'snackbar': return node('Snackbar', { open: true, message: 'Saved' }, family, { role: 'status' })
    case 'switch':
      return variant === 'icons' ? node('Switch', { showIcons: true }, 'switch-thumb-on-icon') : node('Switch')
    case 'tabs':
      return variant === 'scrollable'
        ? node('Tabs', {}, 'tabs-list', { 'data-scrollable': '' }, h(ui.TabsList, { scrollable: true }, h(ui.TabsTrigger, { value: 'tab' }, 'Tab')))
        : node('Tabs')
    case 'text-field':
      return variant === 'counter' ? node('TextField', { maxLength: 8, showCounter: true }, 'text-field-counter') : node('TextField')
    case 'time-picker':
      return variant === 'default' ? node('TimePicker') : node('TimePicker', { mode: variant }, family, { 'data-mode': variant })
    case 'toolbar':
      return variant === 'with-fab' ? node('Toolbar', { action: h(ui.Fab, {}, 'Add') }, 'toolbar-with-fab')
        : node('Toolbar', { variant }, family, { 'data-variant': variant })
    default:
      assert.ok(base[family], 'Missing React contract for ' + family)
      return node(base[family])
  }
}

test('React server entry covers the existing parts and Material variant contracts', async t => {
  const vite = await createServer({ root: app, server: { middlewareMode: true }, appType: 'custom' })
  t.after(() => vite.close())
  const ui = await vite.ssrLoadModule('@southneuhof/loom-m3-react')
  const expected = await baselineExports()
  assert.deepEqual(expected.filter(name => typeof ui[name] !== 'function'), [])

  for (const { family, variants } of manifest) {
    for (const { id } of variants) {
      await t.test(family + ' ' + id, () => {
        const example = contract(ui, family, id)
        const markup = renderToStaticMarkup(example.render)
        const element = [...markup.matchAll(/<[^>]+>/g)].map(([tag]) => tag).find(tag =>
          tag.includes('data-slot="' + example.slot + '"') &&
          Object.entries(example.attributes).every(([name, value]) => tag.includes(name + '="' + value + '"')),
        )
        assert.ok(element, 'Expected ' + example.slot + ' ' + JSON.stringify(example.attributes) + ' in ' + markup.slice(0, 700))
      })
    }
  }
})
