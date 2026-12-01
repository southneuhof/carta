export const slot = name => `[data-slot="${name}"]`

export function installFixtures(ui, core, render) {
  let revision = 0
  window.componentExports = Object.keys(ui).filter(name => !Object.hasOwn(core, name)).sort()
  window.showFixtures = (id, theme) => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    render({ id, revision: ++revision })
    return revision
  }
}

const fixture = (parts, render, open) => ({ parts: parts.split(' '), render, open })
const open = (trigger, parts, action = 'press') => ({ trigger, parts: parts.split(' '), action })

const item = (h, name, value, text) => h(name, { key: value, value }, text)
const choices = (h, name) => [item(h, name, 'alpha', 'Alpha'), item(h, name, 'beta', 'Beta')]
const buttonVariants = ['filled', 'outlined', 'tonal', 'text', 'elevated']
const icon = h => h('span', { 'aria-hidden': 'true' }, '+')

function sheet(side) {
  return fixture('sheet-trigger', ({ h }) => h('Sheet', {}, [
    h('SheetTrigger', {}, `Open ${side} sheet`),
    h('SheetContent', { side }, [
      h('SheetTitle', {}, 'Filters'),
      h('SheetDescription', {}, 'Choose a filter'),
      h('SheetClose', {}, 'Done'),
    ]),
  ]), open('sheet-trigger', side === 'bottom' ? 'sheet-content sheet-handle' : 'sheet-content'))
}

export const fixtures = {
  ...Object.fromEntries(buttonVariants.map(variant => [
    `button-${variant}`, fixture('button', ({ h }) => h('Button', { variant }, 'Continue')),
  ])),
  'disabled-link': fixture('button', ({ h, state, set, output }) => [
    h('Button', { as: 'a', href: '#x', disabled: true, onClick: () => set('clicks', (state.clicks ?? 0) + 1) }, 'Disabled link'),
    output('clicks', 0),
  ]),
  'icon-button': fixture('icon-button', ({ h }) => h('IconButton', { toggle: true, selected: true, ariaLabel: 'Pin' }, icon(h))),
  fab: fixture('fab', ({ h }) => h('Fab', { extended: true, ariaLabel: 'Create' }, 'Create')),
  card: fixture('card', ({ h }) => h('Card', { variant: 'outlined' }, 'Project card')),
  ...Object.fromEntries([0, 42, 1200, 'dot'].map(count => [
    `badge-${count}`, fixture('badge', ({ h }) => h('Badge', count === 'dot' ? { dot: true } : { count })),
  ])),
  chip: fixture('chip chip-remove', ({ h }) => h('Chip', { variant: 'filter', selected: true, removable: true }, 'Filter')),
  divider: fixture('divider', ({ h }) => h('Divider')),
  'list-item': fixture('list-item', ({ h }) => h('ListItem', { variant: 'segmented', interactive: true }, 'Recent')),
  skeleton: fixture('skeleton', ({ h }) => h('Skeleton', { shape: 'md', style: { height: '24px', width: '120px' } })),
  toolbar: fixture('toolbar toolbar-button', ({ h }) => h('Toolbar', {}, h('ToolbarButton', { 'aria-label': 'Edit' }, icon(h)))),
  'app-bar': fixture('app-bar', ({ h }) => h('AppBar', { variant: 'small', title: 'Overview' })),
  'circular-progress': fixture('circular-progress', ({ h }) => h('CircularProgress', { value: 42 })),
  'linear-progress': fixture('linear-progress', ({ h }) => h('LinearProgress', { value: 42, wavy: true })),
  'loading-indicator': fixture('loading-indicator', ({ h }) => h('LoadingIndicator')),
  slider: fixture('slider slider-track slider-range slider-thumb slider-stop', ({ h, model, output }) => [
    h('Slider', { min: 10, max: 50, step: 10, centered: true, showStops: true, ariaLabel: 'Level', ...model('slider', [30]) }),
    output('slider', [30]),
  ]),
  carousel: fixture('carousel carousel-item-frame', ({ h }) => h('Carousel', {
    layout: 'multi-browse', style: { height: '120px' },
  }, ['One', 'Two', 'Three'].map(label => h('CarouselItem', { key: label }, h('span', {}, label))))),
  checkbox: fixture('checkbox checkbox-box', ({ h, model, output }) => [
    h('Checkbox', { label: 'Mixed choice', ...model('checkbox', 'indeterminate', 'checked') }),
    output('checkbox', 'indeterminate'),
  ]),
  switch: fixture('switch switch-thumb', ({ h, model, output }) => [
    h('Switch', { label: 'Alerts', showIcons: true, ...model('switch', false, 'checked') }),
    output('switch', false),
  ]),
  'radio-group': fixture('radio-group radio-group-item', ({ h, model, output }) => [
    h('RadioGroup', { orientation: 'horizontal', ...model('radio', 'alpha') }, ['Alpha', 'Beta'].map(label =>
      h('RadioGroupItem', { key: label, value: label.toLowerCase(), label }))),
    output('radio', 'alpha'),
  ]),
  'text-field-filled': fixture('text-field text-field-container text-field-input text-field-counter', ({ h, model, set }) => [
    h('TextField', { variant: 'filled', label: 'Title', showCounter: true, maxLength: 20, ...model('title', 'One', 'value') }),
    h('button', { type: 'button', onClick: () => set('title', 'External') }, 'Set title'),
  ]),
  'text-field-outlined': fixture('text-field text-field-container text-field-input', ({ h }) =>
    h('TextField', { variant: 'outlined', label: 'Optional title', 'aria-invalid': 'false' })),
  'text-field-error': fixture('text-field text-field-container text-field-input text-field-supporting', ({ h }) =>
    h('TextField', { variant: 'filled', label: 'Required title', errorText: 'Enter a title' })),
  textarea: fixture('textarea textarea-container textarea-input', ({ h, model }) =>
    h('Textarea', { label: 'Notes', ...model('notes', 'A short note') })),
  select: fixture('select-field select-trigger', ({ h, model, output }) => [
    h('Select', model('select', 'alpha'), [
      h('SelectTrigger', { label: 'Delivery', 'aria-invalid': 'false' }),
      h('SelectContent', { align: 'start' }, choices(h, 'SelectItem')),
    ]),
    output('select', 'alpha'),
  ], open('select-trigger', 'select-content select-item')),
  combobox: fixture('combobox combobox-input', ({ h }) => h('Combobox', {}, [
    h('ComboboxAnchor', {}, h('ComboboxInput', { placeholder: 'Find a city' })),
    h('ComboboxContent', {}, [item(h, 'ComboboxItem', 'berlin', 'Berlin'), item(h, 'ComboboxItem', 'oslo', 'Oslo')]),
  ]), open('combobox-input', 'combobox-content combobox-item', 'fill')),
  dialog: fixture('dialog-trigger', ({ h }) => h('Dialog', {}, [
    h('DialogTrigger', {}, 'Open dialog'),
    h('DialogContent', {}, [
      h('DialogTitle', {}, 'Review changes'),
      h('DialogDescription', {}, 'Confirm the new settings'),
      h('DialogClose', {}, 'Done'),
    ]),
  ]), open({ button: 'Open dialog' }, 'dialog-content dialog-close')),
  'sheet-bottom': sheet('bottom'),
  'sheet-right': sheet('right'),
  popover: fixture('popover-trigger', ({ h }) => h('Popover', {}, [
    h('PopoverTrigger', {}, 'Open popover'),
    h('PopoverContent', { 'aria-label': 'Details' }, 'Project details'),
  ]), open({ button: 'Open popover' }, 'popover-content')),
  tooltip: fixture('button', ({ h, adapter }) => h('Tooltip', adapter === 'vue' ? { delayDuration: 0 } : { delay: 0 }, [
    h('TooltipTrigger', adapter === 'vue' ? { asChild: true } : {}, h('Button', { variant: 'text' }, 'Help')),
    h('TooltipContent', {}, 'Project help'),
  ]), open({ button: 'Help' }, 'tooltip-content', 'hover')),
  menu: fixture('menu-trigger', ({ h, set, output }) => [
    h('Menu', {}, [
      h('MenuTrigger', {}, 'Actions'),
      h('MenuContent', { align: 'start' }, ['Alpha', 'Beta'].map(label =>
        h('MenuItem', { key: label, onSelect: () => set('menu', label) }, label))),
    ]),
    output('menu', ''),
  ], open({ button: 'Actions' }, 'menu-content menu-item')),
  'context-menu': fixture('context-menu-trigger', ({ h }) => h('ContextMenu', {}, [
    h('ContextMenuTrigger', { tabindex: 0 }, 'Right click here'),
    h('ContextMenuContent', {}, item(h, 'ContextMenuItem', 'copy', 'Copy')),
  ]), open('context-menu-trigger', 'context-menu-content context-menu-item', 'right')),
  tabs: fixture('tabs tabs-list tabs-trigger tabs-content', ({ h }) => h('Tabs', { defaultValue: 'alpha' }, [
    h('TabsList', {}, choices(h, 'TabsTrigger')),
    item(h, 'TabsContent', 'alpha', 'Alpha panel'),
    item(h, 'TabsContent', 'beta', 'Beta panel'),
  ])),
  accordion: fixture('accordion accordion-trigger accordion-content', ({ h }) => h('Accordion', { defaultValue: 'alpha' },
    ['Alpha', 'Beta', 'Gamma'].map(label => h('AccordionItem', { key: label, value: label.toLowerCase() }, [
      h('AccordionTrigger', {}, label),
      h('AccordionContent', {}, `${label} details`),
    ])))),
  snackbar: fixture('snackbar snackbar-close', ({ h, model }) => h('Snackbar', {
    message: 'Saved', duration: 0, closable: true, ...model('notice', true, 'open'),
  })),
  'fab-menu': fixture('fab-menu fab-menu-trigger', ({ h }) => h('FabMenu', { ariaLabel: 'Create', closeAriaLabel: 'Close create' }, [
    h('FabMenuItem', {}, 'New folder'),
    h('FabMenuItem', {}, 'New document'),
  ]), open('fab-menu-trigger', 'fab-menu-list fab-menu-item')),
  'split-button': fixture('split-button split-button-leading split-button-trailing', ({ h }) =>
    h('SplitButton', {}, 'Save', { menu: h('SplitButtonMenuItem', {}, 'Save as') })),
  'button-group': fixture('button-group button-group-item', ({ h }) => h('ButtonGroup', { variant: 'connected' }, [
    h('ButtonGroupItem', {}, 'One'),
    h('ButtonGroupItem', {}, 'Two'),
  ])),
  'date-picker': fixture('date-picker date-picker-trigger', ({ h, model, output }) => [
    h('DatePicker', { mode: 'modal', locale: 'en-US', label: 'Meeting date', ...model('date', '2026-11-12') }),
    output('date', '2026-11-12'),
  ], open({ button: /^(?:Choose )?Meeting date(?:,|$)/i }, 'dialog-content date-picker-grid')),
  'date-range-picker': fixture('date-picker date-picker-trigger', ({ h, model }) => h('DateRangePicker', {
    mode: 'modal', locale: 'en-US', label: 'Travel dates', ...model('range', ['2026-11-12', '2026-11-18']),
  }), open({ button: /^(?:Choose )?Travel dates(?:,|$)/i }, 'dialog-content date-picker-grid')),
  'time-picker': fixture('time-picker', ({ h, model }) => h('TimePicker', {
    mode: 'input', locale: 'en-US', hourCycle: 24, ...model('inline-time', '14:30'),
  })),
  'time-picker-dialog': fixture('time-picker-opener', ({ h, model, output, adapter }) => [
    h('TimePickerDialog', { mode: 'input', locale: 'en-US', hourCycle: 24, ...model('time', '14:30:15') }, undefined, {
      trigger: h(adapter === 'vue' ? 'DialogTrigger' : 'Button', { 'data-slot': 'time-picker-opener' }, 'Choose time'),
    }),
    output('time', '14:30:15'),
  ], open({ button: 'Choose time' }, 'dialog-content time-picker')),
  'search-bar': fixture('search-bar search-bar-input search-bar-clear', ({ h, model, output }) => [
    h('SearchBar', { ...model('search', 'Project') }),
    output('search', 'Project'),
  ]),
  'search-readonly': fixture('search-bar search-bar-input', ({ h, model, output, adapter }) => [
    h('SearchBar', { [adapter === 'vue' ? 'readonly' : 'readOnly']: true, ...model('search', 'Locked') }),
    output('search', 'Locked'),
  ]),
  'search-view': fixture('button', ({ h }) =>
    h('SearchView', { variant: 'full-screen', ariaLabel: 'Find' }, 'No matches', {
      trigger: h('Button', { variant: 'tonal' }, 'Find'),
    }), open({ button: 'Find' }, 'search-view search-bar-input')),
  'navigation-bar': fixture('navigation-bar navigation-bar-item navigation-bar-item-badge', ({ h }) =>
    h('NavigationBar', { itemLayout: 'horizontal-medium' }, h('NavigationBarItem', { active: true }, 'Inbox', {
      icon: icon(h), badge: h('Badge', { count: 42 }),
    }))),
  'navigation-rail': fixture('navigation-rail navigation-rail-item navigation-rail-item-icon-badge', ({ h, model, state, set }) =>
    h('NavigationRail', model('rail', false, 'expanded'), h('NavigationRailItem', { active: true }, 'Inbox', {
      icon: icon(h), badge: h('Badge', { count: 42 }),
    }), {
      header: h('button', { type: 'button', onClick: () => set('rail', !state.rail) }, 'Toggle rail'),
    })),
}

export function renderFixtures({ adapter, h, state, set, id, revision }) {
  function model(key, initial, prop = 'modelValue') {
    const vueProp = ['value', 'checked'].includes(prop) ? 'modelValue' : prop
    const reactEvent = prop === 'value' ? 'onChange' : prop === 'modelValue' ? 'onValueChange' :
      `on${prop[0].toUpperCase()}${prop.slice(1)}Change`
    const value = state[key] ?? initial
    return adapter === 'vue'
      ? { [vueProp]: value, [`onUpdate:${vueProp}`]: next => set(key, next) }
      : { [prop]: value, [reactEvent]: next => set(key, prop === 'value' ? next.target.value : next) }
  }

  function output(key, initial) {
    return h('output', { 'data-value': key }, String(state[key] ?? initial))
  }

  return h('main', { 'data-revision': revision }, Object.entries(fixtures)
    .filter(([name]) => !id || name === id)
    .map(([id, { render }]) => h('section', { key: id, 'data-fixture': id }, render({ adapter, h, model, state, set, output }))))
}
