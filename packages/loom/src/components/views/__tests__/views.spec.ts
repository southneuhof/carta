import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, ref, toRaw, type Component } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { z } from 'zod'
import { toast } from 'vue-sonner'
import type { CollectionSlotProps } from '../../core/contracts'
import type { DetailViewControls, DetailViewReadyProps, ListFilterField, ListViewSlotActions } from '../contracts'
import type { QueryValues } from '../../../query/contracts'
import type { RecordIdentity } from '../../../contracts'
import { useResourceRuntime } from '../../../adapters/resourceRuntime'
import { FrameworkPlugin } from '../../../adapters/plugin'
import ListView from '../ListView.vue'
import DetailView from '../DetailView.vue'
import PageHeader from '../PageHeader.vue'
import FormView from '../FormView.vue'
import Detail from '../../core/Detail.vue'
import Form from '../../core/Form.vue'
import SelectInput from '../../inputs/SelectInput.vue'
import TextInput from '../../inputs/TextInput.vue'
import { deferred, flush, mountCore } from '../../core/__tests__/harness'
import { testAssetAdapter } from '../../inputs/__tests__/harness'
import type { AssetAdapter } from '../../../assets/contracts'
import { defineResource } from '../../../resources/defineResource'

const nameSchema = z.object({ name: z.string() })
const idNameSchema = z.object({ id: z.string(), name: z.string() })
const tableShape = { schema: nameSchema, columns: { name: { label: 'Nama', read: (r: { name: string }) => r.name } } }
const tableProps = { ...tableShape, data: [{ name: 'Admin' }] }
const detailProps = { schema: nameSchema, fields: { name: { label: 'Nama', read: (r: { name: string }) => r.name } }, data: { name: 'Admin' } }
const cleanups = new Set<() => void>()

const setInput = (input: HTMLInputElement, value: string) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })) }
const findButton = (root: ParentNode, label: string) => [...root.querySelectorAll<HTMLButtonElement>('button')].find((n) => n.textContent?.trim() === label)
const clickButton = (root: ParentNode, label: string) => { const b = findButton(root, label); if (!b) throw new Error(`Button "${label}" was not found.`); b.click() }
const dialog = () => document.body.querySelector<HTMLElement>('[role="dialog"]')
const openFilter = async (view: ReturnType<typeof mountCore>) => { view.find<HTMLButtonElement>('[aria-label="Filter"]')!.click(); await flush() }
const confirmDelete = async (triggerRoot: ParentNode, steps = 1) => { clickButton(triggerRoot, 'Delete'); await flush(steps); clickButton(dialog()!, 'Delete'); await flush(steps) }

function mountControlledList(props: Record<string, unknown>) {
  const table = props.table as Record<string, unknown>
  const query = ref<QueryValues>({ ...(table.query as QueryValues) })
  const updates: QueryValues[] = []
  const view = mountCore(defineComponent({
    setup: () => () => h(ListView, { ...props, table: { ...table, query: query.value }, 'onUpdate:query': (v: QueryValues) => { updates.push({ ...v }); query.value = { ...v } } }),
  }), {})
  return { view, query, updates }
}

function installStorage() {
  const values = new Map<string, string>()
  const setItem = vi.fn((key: string, value: string) => values.set(key, value))
  const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')
  Object.defineProperty(window, 'localStorage', { configurable: true, value: { getItem: (k: string) => values.get(k) ?? null, setItem, removeItem: (k: string) => values.delete(k), get length() { return values.size } } })
  return { values, setItem, restore: () => descriptor ? Object.defineProperty(window, 'localStorage', descriptor) : delete (window as { localStorage?: Storage }).localStorage }
}

async function openColumnSwitch(view: ReturnType<typeof mountCore>, index = 1) {
  view.find<HTMLButtonElement>('[aria-label="Columns"]')!.click()
  await vi.advanceTimersByTimeAsync(0)
  await flush()
  return [...document.querySelectorAll<HTMLElement>('[role="dialog"] [role="switch"]')][index]!
}

describe('ListView', () => {
  it('opens matching tree branches on search and permits manual collapse', async () => {
    const { view, query } = mountControlledList({
      table: { ...tableShape, query: {}, load: async () => ({ data: [{ name: 'Group' }] }) },
      tree: { rowKey: 'name', treeColumn: 'name', expandOnSearch: true, children: (r: { name: string }) => r.name === 'Group' ? [{ name: 'Admin' }] : [] },
    })
    try {
      await flush()
      expect(view.text()).toContain('Group')
      expect(view.text()).not.toContain('Admin')
      query.value = { search: 'Admin' }
      await flush()
      expect(view.all('tbody tr')).toHaveLength(2)
      view.find<HTMLButtonElement>('button[aria-expanded="true"]')!.click()
      await flush()
      expect(view.all('tbody tr')).toHaveLength(1)
      query.value = { search: 'Adm' }
      await flush()
      expect(view.all('tbody tr')).toHaveLength(2)
      query.value = {}
      await flush()
      expect(view.all('tbody tr')).toHaveLength(1)
    } finally {
      view.unmount()
    }
  })

  it('renders context, cell, header, and body slots cleanly', async () => {
    const view = mountCore(ListView, { title: 'Role', description: 'Manage roles.', table: tableProps }, {
      slots: { context: () => h('div', { 'data-context-slot': '' }, 'List summary'), 'cell:name': (s) => h('strong', String((s as { value: unknown }).value)) },
    })
    await flush()
    expect(view.find('h1')?.textContent).toBe('Role')
    expect(view.text()).toContain('Manage roles.')
    expect(view.all('th').map((cell) => cell.textContent)).toEqual(['Nama'])
    expect(view.find('strong')?.textContent).toBe('Admin')
    expect(view.text()).toContain('List summary')
    view.unmount()

    const replaced = mountCore(ListView, { title: 'Role', table: tableProps }, {
      slots: { header: () => h('h2', 'Judul khusus'), body: () => h('p', 'Badan khusus') },
    })
    await flush()
    expect(replaced.find('h1')).toBeNull()
    expect(replaced.find('table')).toBeNull()
    expect(replaced.text()).toContain('Judul khusus')
    expect(replaced.text()).toContain('Badan khusus')
    replaced.unmount()
  })

  it('persists column visibility with debounce, reset cancellation, unmount flush, and namespace isolation', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const storage = installStorage()
    const colsTable = (namespace: string, extra: Record<string, unknown> = {}) => ({
      namespace, schema: z.object({ name: z.string(), status: z.string() }), columns: { name: { label: 'Nama' }, status: { label: 'Status' } }, data: [{ name: 'Admin', status: 'active' }], ...extra,
    })
    const expectedPayload = JSON.stringify({ known: ['name', 'status'], visible: ['name'] })
    let view: ReturnType<typeof mountCore> | undefined
    try {
      view = mountCore(ListView, { table: colsTable('roles') })
      await flush()
      const toggle = await openColumnSwitch(view)
      toggle.click(); await flush()
      expect(view.all('th').map((c) => c.textContent)).toEqual(['Nama'])
      toggle.click(); await flush()
      expect(view.all('th').map((c) => c.textContent)).toEqual(['Nama', 'Status'])
      toggle.click(); await flush()
      expect(storage.setItem).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(200)
      expect(storage.setItem).toHaveBeenCalledExactlyOnceWith('is-framework:roles:table:visible-columns', expectedPayload)

      storage.setItem.mockClear()
      toggle.click(); await flush()
      clickButton(document, 'Reset columns'); await flush()
      await vi.advanceTimersByTimeAsync(200)
      expect(storage.setItem).not.toHaveBeenCalled()
      expect(storage.values.has('is-framework:roles:table:visible-columns')).toBe(false)

      toggle.click(); await flush()
      view.unmount(); view = undefined
      expect(storage.setItem).toHaveBeenCalledExactlyOnceWith('is-framework:roles:table:visible-columns', expectedPayload)
      await vi.advanceTimersByTimeAsync(200)
      expect(storage.setItem).toHaveBeenCalledTimes(1)

      const namespace = ref('original')
      view = mountCore(defineComponent({
        setup: () => () => h(ListView, { table: colsTable(namespace.value, { footerRows: [{ key: 'summary', cells: { status: { text: 'One active role' } } }] }) }),
      }), {})
      await flush()
      ;(await openColumnSwitch(view)).click(); await flush()
      expect(view.all('tfoot td').map((c) => c.textContent)).toEqual([''])

      namespace.value = 'next'; await flush()
      await vi.advanceTimersByTimeAsync(200)
      expect(view.all('tfoot td').map((c) => c.textContent)).toEqual(['', 'One active role'])
      expect(storage.values.get('is-framework:original:table:visible-columns')).toBe(expectedPayload)
      expect(storage.values.has('is-framework:next:table:visible-columns')).toBe(false)
    } finally {
      view?.unmount()
      storage.restore()
      vi.useRealTimers()
    }
  })

  it('passes loaded collection and actions to the collection slot without reloading and toggles live', async () => {
    let calls = 0
    let slotState: Record<string, unknown> | undefined
    const view = mountCore(ListView, {
      table: {
        schema: idNameSchema,
        columns: { name: { label: 'Name' } },
        namespace: 'custom-actions',
        load: () => { calls += 1; return { data: [{ id: '1', name: 'Admin' }], meta: { total: 1, totalPage: 1 } } },
      },
      createRoute: { name: 'test-route' },
      detailRoute: (r: Record<string, unknown>) => ({ name: 'test-route', params: { id: String(r.id) } }),
      updateRoute: (r: Record<string, unknown>) => ({ name: 'test-route', params: { id: String(r.id) } }),
      can: (op: string, r?: Record<string, unknown>) => op === 'delete' && r?.id === '1',
      deleteRecord: async () => undefined,
      recordIdentity: (r: Record<string, unknown>) => String(r.id),
    }, {
      slots: { collection: (s) => { slotState = s; return h('p', { 'data-custom-record': '' }, String((s.records as Array<{ name: string }>)[0]?.name)) } },
    })
    await flush()

    const actions = slotState?.actions as Record<string, unknown>
    expect(calls).toBe(1)
    expect(view.find('[data-custom-record]')?.textContent).toBe('Admin')
    expect(slotState).not.toHaveProperty('load')
    expect(slotState).not.toHaveProperty('data')
    expect(actions?.createRoute).toEqual({ name: 'test-route' })
    expect((actions.detailRoute as (r: Record<string, unknown>) => unknown)({ id: '1' })).toEqual({ name: 'test-route', params: { id: '1' } })
    expect((actions.updateRoute as (r: Record<string, unknown>) => unknown)({ id: '1' })).toEqual({ name: 'test-route', params: { id: '1' } })
    expect((actions.can as (op: string, r?: Record<string, unknown>) => boolean)('delete', { id: '1' })).toBe(true)
    expect((actions.can as (op: string, r?: Record<string, unknown>) => boolean)('delete', { id: '2' })).toBe(false)
    view.unmount()

    const grid = ref(false)
    const toggleView = mountCore(defineComponent({
      setup: () => () => [
        h('button', { 'data-toggle': '', onClick: () => { grid.value = !grid.value } }, 'toggle'),
        h(ListView, { table: { ...tableProps, namespace: 'slot-toggle-live' } }, grid.value ? { collection: () => [h('p', { 'data-collection-body': '' }, 'grid body')] } : {}),
      ],
    }), {})
    await flush()
    expect(toggleView.find('table')).not.toBeNull()
    toggleView.find<HTMLButtonElement>('[data-toggle]')!.click()
    await flush()
    expect(toggleView.find('[data-collection-body]')?.textContent).toBe('grid body')
    expect(toggleView.find('table')).toBeNull()
    toggleView.find<HTMLButtonElement>('[data-toggle]')!.click()
    await flush()
    expect(toggleView.find('table')).not.toBeNull()
    toggleView.unmount()
  })

  it('sends debounced search resetting page and updates custom body plus export from search and filters', async () => {
    vi.useFakeTimers()
    const contexts: Record<string, unknown>[] = []
    const searched = mountControlledList({
      table: { ...tableShape, query: { page: 4, pageSize: 10 }, load: ({ query }: { query: Record<string, unknown> }) => { contexts.push({ ...query }); return { data: [{ name: 'Admin' }] } } },
    })
    try {
      await flush()
      setInput(searched.view.find<HTMLInputElement>('header input')!, 'admin')
      await vi.advanceTimersByTimeAsync(300)
      await flush()
      expect(contexts.at(-1)).toMatchObject({ search: 'admin', page: 1, pageSize: 10 })
    } finally {
      searched.view.unmount()
      vi.useRealTimers()
    }

    const rows = [{ id: '1', name: 'North Depot', status: 'open' }, { id: '2', name: 'North Office', status: 'closed' }, { id: '3', name: 'South Depot', status: 'open' }]
    const loadExport = vi.fn(async () => [rows[0]!])
    const resource = defineResource({
      key: 'custom-body',
      identity: (row: typeof rows[number]) => row.id,
      fields: { name: { label: 'Site' } },
      exports: { list: { load: loadExport } },
      list: {
        permission: null,
        columns: ['name'],
        load: ({ query }) => {
          const data = rows.filter((r) => (!query.search || r.name.includes(String(query.search))) && (!query.status || r.status === query.status))
          return { data, meta: { page: 1, total: data.length, pageSize: 10 } }
        },
      },
    })
    const view = mountCore(ListView, {
      resource,
      filters: { schema: z.object({ status: z.string().optional() }), fields: { status: { renderer: 'text' } }, queryKeys: ['status'], toDraft: (q: QueryValues) => ({ status: q.status }) },
    }, {
      slots: {
        body: (scope) => {
          const { records, exportControls } = scope as unknown as CollectionSlotProps<typeof rows[number]> & { exportControls: { openPreview: () => void } }
          return h('section', [h('p', { 'data-custom-rows': '' }, records.map((r) => r.name).join(', ')), h('button', { onClick: exportControls.openPreview }, 'Preview selection')])
        },
      },
    })
    try {
      const body = () => view.find('[data-custom-rows]')?.textContent
      await vi.waitFor(() => expect(body()).toBe('North Depot, North Office, South Depot'))
      setInput(view.find<HTMLInputElement>('header input')!, 'North')
      await vi.waitFor(() => expect(body()).toBe('North Depot, North Office'))
      await openFilter(view)
      setInput(document.querySelector<HTMLInputElement>('[id$="-field-status"]')!, 'open')
      await vi.waitFor(() => expect(body()).toBe('North Depot'))
      clickButton(view.host, 'Preview selection')
      await vi.waitFor(() => expect(loadExport).toHaveBeenCalledWith(expect.objectContaining({ query: { search: 'North', status: 'open' } })))
    } finally {
      view.unmount()
    }
  })

  it('shows active filters, confirms without extra emits, and resets defaults even when displayed draft is unchanged', async () => {
    const contexts: Record<string, unknown>[] = []
    const load = ({ query }: { query: Record<string, unknown> }) => { contexts.push({ ...query }); return { data: [{ name: 'Admin' }] } }
    const { view, updates } = mountControlledList({
      table: { ...tableShape, query: { search: 'admin', pageSize: 25, page: 3 }, load },
      filters: {
        schema: z.object({ active: z.string() }),
        fields: { active: { label: 'Aktif', renderer: 'text' } },
        defaults: { active: 'yes' },
        queryKeys: ['active'],
        toDraft: (q: Readonly<Record<string, unknown>>) => typeof q.active === 'string' ? { active: q.active } : {},
      },
    })
    await flush()
    const trigger = view.find<HTMLButtonElement>('[aria-label="Filter"]')!
    await openFilter(view)
    setInput(document.querySelector<HTMLInputElement>('[id$="-field-active"]')!, 'no')
    await flush()
    expect(contexts.at(-1)).toMatchObject({ active: 'no', search: 'admin', pageSize: 25, page: 1 })
    expect(document.querySelector('[data-slot="popover-content"] [role="status"]')?.textContent).toBe('1 active')

    const appliedCount = updates.length
    clickButton(document, 'Apply filters')
    await flush()
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(updates).toHaveLength(appliedCount)

    await openFilter(view)
    clickButton(document, 'Reset filter')
    await flush()
    expect(contexts.at(-1)).toMatchObject({ active: 'yes', search: 'admin', pageSize: 25, page: 1 })
    view.unmount()

    const mapped = mountControlledList({
      table: { ...tableShape, query: { status: 'old', page: 3 }, load },
      filters: {
        schema: z.object({ selection: z.string() }).transform(({ selection }) => ({ status: selection })),
        fields: { selection: { label: 'Status', renderer: 'text' } },
        defaults: { selection: 'default' },
        queryKeys: ['status'],
        toDraft: () => ({}),
      },
    })
    await flush()
    await openFilter(mapped.view)
    expect(document.querySelector<HTMLInputElement>('[id$="-field-selection"]')!.value).toBe('default')
    const beforeReset = mapped.updates.length
    clickButton(document, 'Reset filter')
    await flush()
    expect(mapped.updates).toHaveLength(beforeReset + 1)
    expect(mapped.query.value).toMatchObject({ status: 'default', page: 1 })
    mapped.view.unmount()
  })

  it('hydrates and commits transformed async filters while preserving raw input and ignoring stale parses', async () => {
    const staleParse = deferred<void>()
    const externalParse = deferred<void>()
    const contexts: Record<string, unknown>[] = []
    const schema = z.object({ selection: z.string() }).superRefine(({ selection }, ctx) => {
      if (selection === 'invalid') ctx.addIssue({ code: 'custom', message: 'Invalid selection.' })
    }).transform(async ({ selection }) => {
      if (selection === 'slow') await staleParse.promise
      if (selection === 'pending') await externalParse.promise
      const normalized = selection.trim()
      return normalized ? { status: normalized } : {}
    })
    const { view, query, updates } = mountControlledList({
      table: {
        ...tableShape,
        query: { search: 'admin', sort: '-name', status: 'old', retained: 'value', page: 3 },
        defaultPageSize: 25,
        load: ({ query: q }: { query: Record<string, unknown> }) => { contexts.push({ ...q }); return { data: [{ name: 'Admin' }] } },
      },
      filters: {
        schema,
        fields: { selection: { label: 'Status', renderer: 'text' } },
        defaults: { selection: 'default' },
        queryKeys: ['status'],
        toDraft: (v: Readonly<Record<string, unknown>>) => typeof v.status === 'string' ? { selection: v.status } : {},
      },
    })
    await flush()
    await openFilter(view)
    const selection = document.querySelector<HTMLInputElement>('[id$="-field-selection"]')!
    expect(selection.value).toBe('old')

    setInput(selection, '')
    await flush()
    expect(query.value).not.toHaveProperty('status')
    expect(query.value).toMatchObject({ retained: 'value', search: 'admin', sort: '-name', pageSize: 25, page: 1 })

    setInput(selection, ' active ')
    await flush()
    expect(contexts.at(-1)).toMatchObject({ status: 'active', retained: 'value', pageSize: 25, page: 1 })
    expect(selection.value).toBe(' active ')

    const beforeInvalid = updates.length
    setInput(selection, 'invalid')
    await flush()
    expect(updates).toHaveLength(beforeInvalid)
    expect(query.value).toMatchObject({ status: 'active', page: 1 })

    setInput(selection, 'slow')
    await flush()
    setInput(selection, 'chosen')
    await flush()
    staleParse.resolve()
    await flush()
    expect(contexts.at(-1)).toMatchObject({ status: 'chosen' })
    expect(selection.value).toBe('chosen')

    clickButton(document, 'Reset filter')
    await flush()
    expect(selection.value).toBe('old')

    const beforeReplacement = updates.length
    setInput(selection, 'pending')
    await flush()
    query.value = { ...query.value, status: 'external', retained: 'replacement', page: 4 }
    await flush()
    const loadsAfterReplacement = contexts.length
    externalParse.resolve()
    await flush()
    expect(query.value).toMatchObject({ status: 'external', retained: 'replacement', page: 4 })
    expect(contexts).toHaveLength(loadsAfterReplacement)
    expect(updates).toHaveLength(beforeReplacement)
    expect(selection.value).toBe('external')
    view.unmount()
  })

  it('maps raw URL query values without echo and rejects unowned or reserved filter queryKeys', async () => {
    const rawQuery = { page: 4, count: '3', status: ['active'], retained: 'raw' }
    const mapped = mountControlledList({
      table: { ...tableShape, query: rawQuery, load: () => ({ data: [{ name: 'Admin' }] }) },
      filters: {
        schema: z.object({ count: z.number().optional(), status: z.string().optional(), category: z.string().optional() }),
        fields: { count: { label: 'Count', renderer: 'text' }, status: { label: 'Status', renderer: 'text' }, category: { label: 'Category', renderer: 'text' } },
        defaults: { count: 8, status: 'default', category: 'default' },
        queryKeys: ['count', 'status', 'category'],
        toDraft: (v: Readonly<Record<string, unknown>>) => ({
          count: typeof v.count === 'string' && /^\d+$/.test(v.count) ? Number(v.count) : undefined,
          status: typeof v.status === 'string' ? v.status : undefined,
          category: typeof v.category === 'string' ? v.category : undefined,
        }),
      },
    })
    await flush()
    await openFilter(mapped.view)
    expect([...document.querySelectorAll<HTMLInputElement>('[data-slot="popover-content"] input')].map((i) => i.value)).toEqual(['3', '', ''])
    expect(mapped.query.value).toEqual(rawQuery)
    expect(mapped.updates).toHaveLength(0)
    mapped.view.unmount()

    const unownedErrors: unknown[] = []
    const unowned = mountControlledList({
      table: { ...tableShape, query: { status: 'old', page: 3 }, load: () => ({ data: [{ name: 'Admin' }] }) },
      filters: {
        schema: z.object({ selection: z.string() }).transform(({ selection }) => ({ status: selection, unexpected: 'value' })),
        fields: { selection: { label: 'Status', renderer: 'text' } },
        queryKeys: ['status'],
        toDraft: (v: Readonly<Record<string, unknown>>) => typeof v.status === 'string' ? { selection: v.status } : {},
      },
    })
    unowned.view.app.config.errorHandler = (error) => { unownedErrors.push(error) }
    await flush()
    await openFilter(unowned.view)
    setInput(document.querySelector<HTMLInputElement>('[id$="-field-selection"]')!, 'active')
    await flush()
    expect(unownedErrors).toEqual([expect.objectContaining({ message: expect.stringContaining('filters.queryKeys') })])
    expect(unowned.query.value).toEqual({ status: 'old', page: 3 })
    unowned.view.unmount()

    const setupErrors: unknown[] = []
    const host = document.createElement('div')
    const app = createApp(defineComponent({
      setup: () => () => h(ListView, {
        table: { ...tableProps, query: { page: 2 } },
        filters: { schema: z.object({ page: z.number().optional() }), fields: { page: { label: 'Page', renderer: 'number' } }, queryKeys: ['page'], toDraft: () => ({}) },
      }),
    }))
    app.config.errorHandler = (error, _instance, info) => { if (info === 'setup function') setupErrors.push(error) }
    app.use(createRouter({ history: createMemoryHistory(), routes: [{ path: '/:pathMatch(.*)*', name: 'test-route', component: { render: () => null } }] }))
    app.use(FrameworkPlugin, { adapters: { assets: testAssetAdapter } })
    app.mount(host)
    expect(setupErrors).toEqual([expect.objectContaining({
      message: '[loom][SURFACE_OPTION_INVALID] filters.queryKeys cannot include the reserved ListView query key "page".',
    })])
    app.unmount()
    host.remove()
  })

  it('omits popover in slot mode or when all filters are inline, and binds inline controls', async () => {
    const query = ref<QueryValues>({ page: 1, pageSize: 10 })
    const updates: QueryValues[] = []
    const view = mountCore(ListView, {
      title: 'Work Orders',
      filterControls: 'slot',
      table: { ...tableProps, query: query.value },
      filters: {
        schema: z.object({ status: z.string().optional() }),
        fields: { status: { label: 'Status', renderer: 'select', props: { data: [{ id: 'open', name: 'Open' }, { id: 'closed', name: 'Closed' }] } } },
        queryKeys: ['status'],
        toDraft: (current) => ({ status: typeof current.status === 'string' ? current.status : undefined }),
      },
      'onUpdate:query': (next: QueryValues) => { updates.push(next); query.value = { ...next } },
    }, {
      slots: {
        'inline-filters': ({ field }: { field: (key: 'status') => ListFilterField<string> }) => {
          const status = field('status')
          return h('div', { 'data-quick-filters': '' }, [
            h('span', { 'data-filter-label': '' }, status.label),
            h(SelectInput, status.input),
            ...status.options.map((o) => h('button', { type: 'button', 'data-chip': o.id, onClick: () => status.setValue(o.id) }, o.label)),
          ])
        },
      },
    })
    await flush()
    expect(view.find('[aria-label="Filter"]')).toBeNull()
    expect(view.find('[data-filter-label]')?.textContent).toBe('Status')
    expect(view.find('[data-quick-filters] label')).toBeNull()
    expect(view.find<HTMLInputElement>('input[role="combobox"][aria-label="Status"]')?.placeholder).toBe('Status')
    expect(view.all('[data-chip]').map((n) => n.textContent)).toEqual(['Open', 'Closed'])
    view.find<HTMLButtonElement>('[data-chip="closed"]')!.click()
    await flush()
    expect(updates.at(-1)).toMatchObject({ status: 'closed', page: 1 })
    view.unmount()

    const allInline = mountCore(ListView, {
      table: tableProps,
      filters: { schema: z.object({ status: z.string().optional() }), fields: { status: { label: 'Status', renderer: 'text' } }, inlineKeys: ['status'], queryKeys: ['status'], toDraft: () => ({}) },
    })
    await flush()
    expect(allInline.find('button[aria-label="Filter"]')).toBeNull()
    allInline.unmount()
  })

  it.each([undefined, 'central'])('shares inline and popover filters and resets the depot to %s', async (defaultDepot) => {
    const updates: QueryValues[] = []
    const view = mountCore(ListView, {
      table: tableProps,
      filters: {
        schema: z.object({ status: z.literal('open').optional(), depotId: z.string().optional() }),
        fields: { status: { label: 'Status', renderer: 'text', props: { placeholder: 'Work order status' } }, depotId: { label: 'Depot', renderer: 'text' } },
        sections: [{ title: 'Status filters', fields: ['status'] }, { title: 'Depot filters', fields: ['depotId'] }],
        inlineKeys: ['status'],
        defaults: { depotId: defaultDepot },
        queryKeys: ['status', 'depotId'],
        toDraft: (query: Readonly<QueryValues>) => query,
      },
      'onUpdate:query': (query: QueryValues) => updates.push(query),
    }, {
      slots: {
        'inline-filters': ({ field, touch }: { field: (key: 'status') => ListFilterField<string>; touch: (key: 'status') => void }) =>
          h(TextInput, { ...field('status').input, 'onValidation:touch': () => touch('status') }),
      },
    })
    try {
      await flush()
      const status = view.find<HTMLInputElement>('input[aria-label="Status"]')!
      const trigger = view.find<HTMLButtonElement>('button[aria-label="Filter"]')!
      const popover = () => document.querySelector('[data-slot="popover-content"]')!

      expect(status.placeholder).toBe('Work order status')
      setInput(status, 'open')
      await flush()
      expect(updates.at(-1)).toMatchObject({ status: 'open' })

      await openFilter(view)
      expect(popover().querySelector('label')?.textContent?.trim()).toBe('Depot')
      expect(popover().textContent).not.toContain('Status filters')
      if (defaultDepot === undefined) expect(popover().querySelector('[role="status"]')).toBeNull()

      setInput(popover().querySelector<HTMLInputElement>('input')!, 'north')
      await flush()
      clickButton(popover(), 'Apply filters')
      await flush()
      expect(updates.at(-1)).toMatchObject({ status: 'open', depotId: 'north' })
      expect(trigger.getAttribute('aria-expanded')).toBe('false')

      await openFilter(view)
      expect(popover().querySelector('[role="status"]')?.textContent).toBe('1 active')

      setInput(status, 'invalid')
      await flush()
      status.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
      await flush()
      expect(status.getAttribute('aria-invalid')).toBe('true')
      expect(popover().querySelector('[role="alert"]')).toBeNull()
      setInput(status, 'open')
      await flush()

      clickButton(popover(), 'Reset filter')
      await flush()
      expect(status.value).toBe('open')
      expect(popover().querySelector('input')?.value).toBe(defaultDepot ?? '')
      expect(updates.at(-1)).toMatchObject({ status: 'open' })
      expect(updates.at(-1)?.depotId).toBe(defaultDepot)
    } finally {
      view.unmount()
    }
  })

  it('runs server-side export downloads without pagination, surfaces failures, and respects exportAccess', async () => {
    const receivedQueries: Array<Record<string, unknown>> = []
    let fail = false
    const run = vi.fn(async ({ query, signal }: { query: Record<string, unknown>; signal: AbortSignal }) => {
      expect(signal).toBeInstanceOf(AbortSignal)
      receivedQueries.push(query)
      if (fail) throw new Error('CSV export failed.')
    })
    const view = mountCore(ListView, {
      title: 'Incidents',
      table: { ...tableProps, query: { status: 'reported', search: 'valve', page: 3, pageSize: 20 } },
      export: { formats: [], downloads: [{ label: 'Export CSV', run }] },
    })
    await flush()
    const button = view.find<HTMLButtonElement>('button[aria-label="Export CSV"]')!
    button.click()
    await flush()
    expect(receivedQueries[0]).toEqual({ status: 'reported', search: 'valve' })
    fail = true
    button.click()
    await flush()
    expect(view.find('[role="alert"]')?.textContent).toContain('CSV export failed.')
    view.unmount()

    const denied = mountCore(ListView, { title: 'Incidents', exportAccess: () => false, table: tableProps, export: { formats: [], downloads: [{ label: 'Export CSV', run }] } })
    await flush()
    expect(denied.find('button[aria-label="Export CSV"]')).toBeNull()
    denied.unmount()
  })
})

describe('PageHeader', () => {
  it('omits Back button unless backTo is provided', async () => {
    const topLevel = mountCore(PageHeader, { title: 'Dispatch Board', description: 'Live work queue.' })
    await flush()
    expect(topLevel.find('[aria-label="Back"]')).toBeNull()
    expect(topLevel.find('h1')?.textContent).toBe('Dispatch Board')
    topLevel.unmount()

    const linked = mountCore(PageHeader, { title: 'Work Order', backTo: { name: 'test-route' } })
    await flush()
    expect(linked.find<HTMLAnchorElement>('a[aria-label="Back"]')).not.toBeNull()
    linked.unmount()
  })
})

describe('DetailView', () => {
  it('renders navigation chrome, controls, detail rows, and omits Back when backTo is false', async () => {
    const view = mountCore(DetailView, { title: 'Role', backTo: { name: 'test-route' }, detail: detailProps }, {
      uiDefaults: { backLabel: 'Kembali' },
      slots: { controls: () => h('button', { 'data-controls-slot': '' }, 'Ubah') },
    })
    await flush()
    expect(view.all('h1')).toHaveLength(1)
    expect(view.find('h1')?.textContent).toBe('Role')
    expect(view.all('th[scope="row"]').map((n) => n.textContent)).toEqual(['Nama'])
    expect(view.text()).toContain('Admin')
    expect(view.find<HTMLAnchorElement>('a[aria-label="Kembali"]')?.getAttribute('href')).toBe(view.router.resolve({ name: 'test-route' }).href)
    expect(view.find('header [data-controls-slot]')).not.toBeNull()
    expect(view.find('footer')).toBeNull()
    view.unmount()

    const noBack = mountCore(DetailView, { title: 'Role', backTo: false, detail: detailProps })
    await flush()
    expect(noBack.find('[aria-label="Back"]')).toBeNull()
    noBack.unmount()
  })

  it('forwards loading, value, and ready body slot scopes without repeating the load', async () => {
    const result = deferred<{ name: string }>()
    const record = { name: 'Loaded role' }
    const load = vi.fn(() => result.promise)
    const sourceGuard = { beforeLoad: vi.fn(), record: vi.fn() }
    const valueScopes: Array<Record<string, unknown>> = []
    const view = mountCore(DetailView, {
      title: 'Role',
      detail: { schema: nameSchema, fields: { name: { label: 'Name' } }, load, sourceGuard },
    }, {
      slots: {
        loading: () => h('p', { 'data-detail-loading': '' }, 'Loading role'),
        'value:name': (scope) => { valueScopes.push(scope); return h('em', { 'data-detail-value': '' }, String(scope.value)) },
      },
    })
    await flush()
    expect(view.find('[data-detail-loading]')?.textContent).toBe('Loading role')
    result.resolve(record)
    await flush()
    expect(load).toHaveBeenCalledOnce()
    expect(sourceGuard.beforeLoad).toHaveBeenCalledOnce()
    expect(sourceGuard.record).toHaveBeenCalledExactlyOnceWith(record)
    expect(view.find('[data-detail-value]')?.textContent).toBe('Loaded role')
    expect(toRaw(valueScopes.at(-1)?.record)).toBe(record)
    view.unmount()

    const bodyDeferred = deferred<{ name: string }>()
    let readyDetail: DetailViewReadyProps<{ name: string }>['detail'] | undefined
    const bodyView = mountCore(DetailView, {
      title: 'Role',
      detail: { schema: nameSchema, fields: { name: { label: 'Name' } }, id: '1', load: () => bodyDeferred.promise },
    }, {
      slots: {
        loading: () => h('p', { 'data-detail-loading': '' }, 'Loading role'),
        body: ({ record: readyRecord, detail }: DetailViewReadyProps<{ name: string }>) => {
          readyDetail = detail
          return h('section', { 'data-detail-body': '' }, [h(Detail, { ...detail }), h('aside', { 'data-detail-sibling': '' }, `Sibling ${readyRecord.name}`)])
        },
        controls: ({ loading, record: r }: DetailViewControls<{ name: string }>) =>
          h('button', { 'data-detail-controls': '', disabled: loading }, r ? `Edit ${r.name}` : 'Edit'),
      },
    })
    await flush()
    expect(bodyView.find<HTMLButtonElement>('[data-detail-controls]')?.disabled).toBe(true)
    expect(bodyView.find('[data-detail-body]')).toBeNull()
    bodyDeferred.resolve(record)
    await flush()
    expect(bodyView.find('[data-detail-controls]')?.textContent).toBe('Edit Loaded role')
    expect(bodyView.find('[data-detail-body] tbody tr td:last-child')?.textContent).toBe('Loaded role')
    expect(bodyView.find('[data-detail-sibling]')?.textContent).toBe('Sibling Loaded role')
    expect(readyDetail).not.toHaveProperty('load')
    bodyView.unmount()
  })

  it('orders Edit and Delete before slot controls and supports record-scoped title and description slots', async () => {
    const view = mountCore(DetailView, {
      title: 'Fallback Title',
      backTo: { name: 'test-route' },
      detail: { schema: z.object({ id: z.string(), code: z.string(), title: z.string() }), fields: { title: { label: 'Title' } }, data: { id: 'inc-1', code: 'INC-1', title: 'Cooling pipe leak' } },
      updateRoute: (r: { id: string }) => ({ name: 'test-route', query: { edit: r.id } }),
      deleteRecord: async () => undefined,
      recordIdentity: (r: { id: string }) => r.id,
      can: (op: string) => op === 'update' || op === 'delete',
    }, {
      slots: {
        title: ({ record }: DetailViewControls<{ id: string; code: string; title: string }>) => record?.title ?? 'Incident',
        description: ({ record }: DetailViewControls<{ id: string; code: string; title: string }>) => record?.code ?? '',
        controls: () => h('button', 'Certify closure'),
      },
    })
    await flush()
    expect(view.find('h1')?.textContent?.trim()).toBe('Cooling pipe leak')
    expect(view.find('header p')?.textContent?.trim()).toBe('INC-1')
    expect(view.all<HTMLElement>('header a, header button').filter((e) => e.getAttribute('aria-label') !== 'Back').map((e) => e.textContent?.trim()))
      .toEqual(['Edit', 'Delete', 'Certify closure'])
    expect(view.all<HTMLAnchorElement>('header a').find((n) => n.textContent?.includes('Edit'))?.getAttribute('href')).toContain('edit=inc-1')
    view.unmount()
  })

  it('navigates after delete across route, rebind, and history backTo, and handles destination errors or record switches', async () => {
    const pendingDelete = deferred<void>()
    const tick = ref(0)
    const deleteRecord = vi.fn(async () => { tick.value += 1; await pendingDelete.promise })
    const makeDeleteProps = (id: string, name: string, backTo: unknown, del: typeof deleteRecord | (() => Promise<void>)) => ({
      title: 'Zone',
      backTo,
      detail: { schema: idNameSchema, fields: { name: { label: 'Name' } }, id, resource: 'zones', data: { id, name } },
      deleteRecord: del,
      recordIdentity: (r: { id: string }) => r.id,
      can: (op: string) => op === 'delete',
    })

    const view = mountCore(defineComponent({ setup: () => () => h(DetailView, makeDeleteProps('z-1', 'North', { name: 'test-route' }, deleteRecord)) }), {})
    const replaceSpy = vi.spyOn(view.router, 'replace')
    await flush()
    await confirmDelete(view.find('header')!)
    pendingDelete.resolve(undefined)
    await flush()
    expect(deleteRecord).toHaveBeenCalledWith({ id: 'z-1', name: 'North' })
    expect(replaceSpy).toHaveBeenCalledWith({ name: 'test-route' })
    view.unmount()

    const historyView = mountCore(DetailView, makeDeleteProps('z-2', 'South', 'history', async () => undefined))
    const backSpy = vi.spyOn(historyView.router, 'back').mockImplementation(() => undefined)
    await flush()
    await confirmDelete(historyView.find('header')!, 5)
    expect(backSpy).toHaveBeenCalledOnce()
    historyView.unmount()

    const normalizeError = vi.fn(() => ({ message: 'Write failed' }))
    const failure = vi.spyOn(toast, 'error').mockImplementation(() => '')
    const destFail = mountCore(DetailView, { detail: detailProps, afterDeleteTo: '/overview', deleteRecord: async () => undefined }, { adapters: { data: { normalizeError } } })
    try {
      await destFail.router.isReady()
      destFail.router.beforeEach((target) => { if (target.path === '/overview') throw new Error('Destination could not load') })
      destFail.router.onError(() => undefined)
      await flush()
      await confirmDelete(destFail.find('header')!)
      await vi.waitFor(() => expect(failure).toHaveBeenCalledExactlyOnceWith('Destination could not load'))
      expect(normalizeError).not.toHaveBeenCalled()
    } finally {
      destFail.unmount()
      failure.mockRestore()
    }

    const record = ref({ id: 'first', name: 'First record' })
    const pending = deferred<{ removed: string }>()
    let deletion: Promise<unknown> | undefined
    const switchView = mountCore(defineComponent({
      setup: () => () => h(DetailView, {
        detail: { schema: idNameSchema, fields: { name: { label: 'Name' } }, id: record.value.id, data: record.value },
        afterDeleteTo: '/overview',
        deleteRecord: () => pending.promise,
      }, {
        controls: ({ record: current, deleteRecord: runDelete }: DetailViewControls<{ id: string; name: string }>) =>
          h('button', { 'data-testid': 'slot-delete', onClick: () => { if (current) deletion = runDelete?.(current) } }, 'Delete record'),
      }),
    }), {})
    const switchReplace = vi.spyOn(switchView.router, 'replace')
    await switchView.router.isReady()
    await flush()
    switchView.find<HTMLButtonElement>('[data-testid="slot-delete"]')!.click()
    record.value = { id: 'second', name: 'Second record' }
    await flush()
    pending.resolve({ removed: 'first' })
    await expect(deletion).resolves.toEqual({ removed: 'first' })
    expect(switchView.text()).toContain('Second record')
    expect(switchReplace).not.toHaveBeenCalled()
    switchView.unmount()
  })
})

describe('FormView', () => {
  const formProps = (submit: () => Promise<unknown>) => ({ schema: nameSchema, fields: { name: { label: 'Nama', renderer: 'text' } }, initialData: { name: 'Admin' }, submit })
  const saveBtn = (view: ReturnType<typeof mountCore>) => view.find<HTMLButtonElement>('button[type="submit"]')!
  const cancelBtn = (view: ReturnType<typeof mountCore>) => findButton(view.host, 'Cancel')!

  it('shows Save only when nested Form has submit and exposes managed state and methods via ref', async () => {
    const modelOnly = { schema: nameSchema, fields: { name: { label: 'Nama', renderer: 'text' } }, modelValue: { name: 'Admin' } }
    const noSubmit = mountCore(defineComponent({
      setup: () => () => h('main', [h('section', { id: 'direct' }, [h(Form, modelOnly)]), h('section', { id: 'view' }, [h(FormView, { form: modelOnly })])]),
    }), {})
    await flush()
    expect(noSubmit.find('#direct form button[type="submit"]')).toBeNull()
    expect(noSubmit.find('#view form button[type="submit"]')).toBeNull()
    expect(findButton(noSubmit.find('#view')!, 'Cancel')).not.toBeUndefined()
    noSubmit.unmount()

    const load = vi.fn(async () => ({ name: 'Loaded role' }))
    const pending = deferred<{ id: number }>()
    const submit = vi.fn(() => pending.promise)
    const exposed = ref<Record<string, unknown> | null>(null)
    const view = mountCore(defineComponent({
      setup: () => () => h(FormView, {
        form: { schema: nameSchema, fields: { name: { renderer: 'text' } }, load, submit },
        successMessage: false,
        ref: (v: unknown) => { exposed.value = v as Record<string, unknown> | null },
      }),
    }), {})
    await flush()
    expect(exposed.value).toMatchObject({ draft: { name: 'Loaded role' }, dirty: false, submitting: false, validating: false, inputPending: false })

    setInput(view.find<HTMLInputElement>('input')!, 'Updated role')
    await flush()
    expect(exposed.value).toMatchObject({ draft: { name: 'Updated role' }, dirty: true })
    expect(await (exposed.value?.validate as () => Promise<unknown>)()).toEqual({ success: true, data: { name: 'Updated role' } })

    const submitting = (exposed.value?.submit as () => Promise<void>)()
    await flush()
    expect(exposed.value).toMatchObject({ submitting: true, submitPending: true })
    pending.resolve({ id: 1 })
    await submitting
    expect(submit.mock.calls[0]?.[0]).toEqual({ name: 'Updated role' })
    ;(exposed.value?.reset as () => void)()
    await flush()
    expect(exposed.value).toMatchObject({ draft: { name: 'Loaded role' }, dirty: false })
    await (exposed.value?.refresh as () => Promise<void>)()
    expect(load).toHaveBeenCalledTimes(2)
    view.unmount()
  })

  it('renders create/update chrome, re-emits submit, and supports header, body, controls, and footer slots', async () => {
    const onSubmitted = vi.fn()
    const create = mountCore(FormView, { title: 'Create Role', description: 'Set user access.', form: { ...formProps(async () => ({ id: 1 })), submitLabel: 'Kirim' }, onSubmitted }, {
      slots: { controls: () => h('button', { 'data-controls-slot': '' }, 'Bantuan'), footer: () => h('button', { 'data-footer-slot': '' }, 'Kembali') },
    })
    await flush()
    expect(create.find('h1')?.textContent).toBe('Create Role')
    expect(create.text()).toContain('Set user access.')
    expect(create.find('button[aria-label="Back"]')).not.toBeNull()
    expect(create.find('header [data-controls-slot]')).not.toBeNull()
    expect(create.find('[data-footer-slot]')).not.toBeNull()
    create.find('form')!.dispatchEvent(new Event('submit'))
    await flush()
    expect(onSubmitted).toHaveBeenCalledWith({ result: { id: 1 }, values: { name: 'Admin' } })
    create.unmount()

    const updateSubmit = vi.fn(async () => undefined)
    const update = mountCore(FormView, { title: 'Edit Role', form: { ...formProps(updateSubmit), load: async () => ({ name: 'Editor' }) } })
    await flush()
    update.find('form')!.dispatchEvent(new Event('submit'))
    await flush()
    expect(updateSubmit.mock.calls[0]?.[0]).toEqual({ name: 'Editor' })
    update.unmount()

    const replaced = mountCore(FormView, { title: 'Create Role', form: formProps(async () => undefined) }, {
      slots: { header: () => h('h2', { 'data-header-slot': '' }, 'Header'), body: () => h('p', { 'data-body-slot': '' }, 'Body') },
    })
    await flush()
    expect(replaced.find('h1')).toBeNull()
    expect(replaced.find('form')).toBeNull()
    expect(replaced.find('[data-header-slot]')).not.toBeNull()
    expect(replaced.find('[data-body-slot]')).not.toBeNull()
    replaced.unmount()
  })

  it('tracks submitting, post-write block, and pending file uploads across Save and Cancel buttons', async () => {
    const postWriteSubmit = vi.fn(async () => { throw Object.assign(new Error('May have saved.'), { postWrite: true }) })
    const postWriteView = mountCore(FormView, { form: formProps(postWriteSubmit) })
    await flush()
    saveBtn(postWriteView).click()
    await (postWriteView.exposed().submit as () => Promise<void>)()
    await flush()
    expect(postWriteView.exposed().postWriteError).toMatchObject({ postWrite: true })
    expect(saveBtn(postWriteView).disabled).toBe(true)
    expect(cancelBtn(postWriteView).disabled).toBe(false)
    expect(postWriteView.find('[role="alert"]')?.textContent).toContain('Check the record before starting another save.')
    expect(postWriteSubmit).toHaveBeenCalledOnce()
    postWriteView.unmount()

    const pendingSubmit = deferred<{ id: number }>()
    const labelsView = mountCore(FormView, { form: { ...formProps(() => pendingSubmit.promise), submitLabel: 'Save role', submittingLabel: 'Saving role' } })
    await flush()
    expect(saveBtn(labelsView).textContent).toBe('Save role')
    labelsView.find('form')!.dispatchEvent(new Event('submit'))
    await flush()
    expect(saveBtn(labelsView).textContent).toBe('Saving role')
    expect(saveBtn(labelsView).disabled).toBe(true)
    expect(cancelBtn(labelsView).disabled).toBe(true)
    pendingSubmit.resolve({ id: 1 })
    await flush()
    labelsView.unmount()

    const uploadDeferred = deferred<{ kind: 'file'; id: string; url: string; name: string }>()
    const uploadView = mountCore(FormView, {
      form: {
        schema: z.object({ files: z.array(z.object({ kind: z.literal('file'), id: z.string(), url: z.string(), name: z.string() })) }),
        fields: { files: { label: 'Files', renderer: 'file', props: { multi: true } } },
        initialData: { files: [] },
        submit: async () => undefined,
      },
    }, { adapters: { assets: { ...testAssetAdapter, upload: (() => uploadDeferred.promise) as AssetAdapter['upload'] } } })
    await flush()
    const fileInput = uploadView.find<HTMLInputElement>('input[type="file"]')!
    Object.defineProperty(fileInput, 'files', { configurable: true, value: [new File(['first'], 'first.pdf', { type: 'application/pdf' })] })
    fileInput.dispatchEvent(new Event('change'))
    await flush()
    expect(saveBtn(uploadView).disabled).toBe(true)
    expect(cancelBtn(uploadView).disabled).toBe(false)
    uploadDeferred.resolve({ kind: 'file', id: '/uploads/first.pdf', url: 'https://files.test/first.pdf', name: 'first.pdf' })
    await flush()
    expect(saveBtn(uploadView).disabled).toBe(false)
    uploadView.unmount()
  })

  it('uses browser history on Cancel without resetting draft and forwards actions slot scope', async () => {
    const view = mountCore(FormView, { form: formProps(async () => undefined) })
    await flush()
    setInput(view.find<HTMLInputElement>('input')!, 'Diubah')
    await flush()
    const back = vi.spyOn(view.router, 'back')
    clickButton(view.host, 'Cancel')
    await flush()
    expect(view.find<HTMLInputElement>('input')!.value).toBe('Diubah')
    expect(back).toHaveBeenCalledOnce()
    view.unmount()

    const pending = deferred<{ id: number }>()
    const scopes: Array<Record<string, unknown>> = []
    const slotted = mountCore(FormView, { form: formProps(() => pending.promise) }, {
      slots: { actions: (scope) => { scopes.push(scope); return h('button', { type: 'submit', 'data-form-actions-slot': '' }, 'Save custom') } },
    })
    await flush()
    expect(scopes.at(-1)).toEqual(expect.objectContaining({ submit: expect.any(Function), reset: expect.any(Function), submitting: false, submitPending: false, validating: false, dirty: false, inputPending: false }))
    expect(findButton(slotted.host, 'Cancel')).toBeUndefined()
    slotted.find<HTMLButtonElement>('[data-form-actions-slot]')!.click()
    await flush()
    expect(scopes.at(-1)).toEqual(expect.objectContaining({ submitting: true, submitPending: true }))
    pending.resolve({ id: 1 })
    await flush()
    slotted.unmount()
  })

  it('guards dirty route exits, preserves drafts when staying, and registers native unload protection', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/form', name: 'form', component: FormView, props: { title: 'Edit Role', form: formProps(async () => undefined) } },
        { path: '/other', name: 'other', component: defineComponent({ setup: () => () => h('p', 'Other page') }) },
      ],
    })
    const app = createApp(defineComponent({ setup: () => () => h(RouterView) })).use(router).use(FrameworkPlugin)
    await router.push({ name: 'form' })
    await router.isReady()
    app.mount(host)
    try {
      await flush()
      const dispatchUnload = () => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented }
      expect(dispatchUnload()).toBe(false)

      setInput(host.querySelector<HTMLInputElement>('input')!, 'Editor')
      await flush()
      expect(dispatchUnload()).toBe(true)

      const stayNav = router.push({ name: 'other' })
      await flush()
      expect(document.body.textContent).toContain('Discard unsaved changes?')
      clickButton(document.body, 'Stay')
      await stayNav
      await flush()
      expect(router.currentRoute.value.name).toBe('form')
      expect(host.querySelector<HTMLInputElement>('input')!.value).toBe('Editor')

      const discardNav = router.push({ name: 'other' })
      await flush()
      clickButton(document.body, 'Discard changes')
      await discardNav
      expect(router.currentRoute.value.name).toBe('other')
    } finally {
      app.unmount()
      host.remove()
    }
  })

  it('handles default navigation, afterSubmit hooks, and post-submit failures without losing mounted state', async () => {
    async function runSubmit(options: Record<string, unknown>) {
      const view = mountCore(FormView, { form: formProps(async () => ({ id: '1', name: 'Admin' })), ...options })
      const replace = vi.spyOn(view.router, 'replace')
      view.find('form')!.dispatchEvent(new Event('submit'))
      await flush()
      const outcome = { calls: replace.mock.calls.map((a) => a[0]), hasForm: view.find('form') !== null, text: view.text() }
      view.unmount()
      return outcome
    }

    expect((await runSubmit({ defaultTo: (r: { id: string }) => `/records/${r.id}` })).calls).toEqual(['/records/1'])
    expect((await runSubmit({ defaultTo: '/records' })).calls).toEqual(['/records'])
    expect((await runSubmit({})).calls).toEqual([])

    const order: string[] = []
    expect((await runSubmit({ defaultTo: '/default', afterSubmit: async () => { order.push('effect') } })).calls).toEqual(['/default'])
    expect(order).toEqual(['effect'])
    expect((await runSubmit({ defaultTo: '/default', afterSubmit: () => '/ignored' })).calls).toEqual(['/default'])
    expect((await runSubmit({ defaultTo: '/default', afterSubmit: async ({ navigate }: { navigate: (t: string) => Promise<void> }) => navigate('/custom') })).calls).toEqual(['/custom'])
    expect((await runSubmit({ defaultTo: '/default', afterSubmit: ({ preventDefaultNavigation }: { preventDefaultNavigation: () => void }) => preventDefaultNavigation() })).calls).toEqual([])

    expect(await runSubmit({ defaultTo: '/default', afterSubmit: async () => { throw new Error('follow-up') } })).toMatchObject({ hasForm: true, calls: [] })

    const submitted = vi.fn()
    const failedDest = await runSubmit({ defaultTo: () => { throw new Error('destination') }, onSubmitted: submitted })
    expect(submitted).toHaveBeenCalledOnce()
    expect(failedDest.hasForm).toBe(true)
    expect(failedDest.text).not.toContain('The form could not be submitted.')
  })
})

type DeleteRow = { tenant: string; id: string; name: string; reversed: boolean }
const deleteIdentity = (r: DeleteRow): RecordIdentity => r.reversed ? { id: r.id, tenant: r.tenant } : { tenant: r.tenant, id: r.id }
const deleteRowSchema = z.object({ tenant: z.string(), id: z.string(), name: z.string(), reversed: z.boolean() })

function mountBoundDeleteList(load: (ctx: { signal: AbortSignal }) => Promise<{ data: DeleteRow[] }>, options: { collection?: boolean; run?: (id: string) => Promise<unknown> } = {}) {
  const run = vi.fn(options.run ?? (async () => undefined))
  const makeResource = (key: string) => defineResource({ key, identity: deleteIdentity, list: { permission: null, schema: deleteRowSchema, columns: { name: {} }, load }, delete: { permission: null, run } })
  const resources = new Map(['bound-delete-recovery', 'replacement-delete-recovery'].map((k) => [k, { resource: makeResource(k) }]))
  const owner = ref('bound-delete-recovery')
  let actions: ListViewSlotActions<DeleteRow> | undefined
  let client: ReturnType<typeof useResourceRuntime>['queryClient'] | undefined
  const view = mountCore(defineComponent({
    setup(_, { expose }) {
      client = useResourceRuntime().queryClient
      expose({ setResource: (v: string) => { owner.value = v } })
      return () => {
        const props = resources.get(owner.value)!
        const slots = { collection: (s: CollectionSlotProps<DeleteRow> & { actions?: ListViewSlotActions<DeleteRow> }) => { actions = s.actions; return h('div', s.records.map((r) => h('span', { key: r.id }, r.name))) } }
        return options.collection === false ? h(ListView as Component, props) : h(ListView as Component, props, slots)
      }
    },
  }), {})
  let active = true
  const unmount = () => { if (!active) return; active = false; view.unmount(); client!.clear() }
  cleanups.add(unmount)
  return { view, run, actions: () => actions!, unmount, setResource: (v: string) => (view.exposed().setResource as (x: string) => void)(v) }
}

describe('ListView actions and delete outcomes', () => {
  afterEach(() => {
    for (const cleanup of cleanups) cleanup()
    cleanups.clear()
    vi.restoreAllMocks()
  })

  const baseTable = { schema: idNameSchema, columns: { name: { label: 'Name' } }, namespace: 'action-overrides' }
  const mountActions = (slots: Record<string, unknown> = {}, overrides: Record<string, unknown> = {}) =>
    mountCore(ListView, {
      table: { ...baseTable, load: () => ({ data: [{ id: '1', name: 'Admin' }], meta: { total: 1, totalPage: 1 } }) },
      createRoute: { name: 'test-route' },
      detailRoute: (r: Record<string, unknown>) => `/records/${String(r.id)}`,
      updateRoute: (r: Record<string, unknown>) => `/records/${String(r.id)}/edit`,
      can: (op: string, r?: Record<string, unknown>) => op === 'delete' ? r?.id === '1' : ['create', 'detail', 'update'].includes(op),
      deleteRecord: async () => undefined,
      recordIdentity: (r: Record<string, unknown>) => String(r.id),
      ...overrides,
    }, { slots })

  it('renders native controls with labels and order, and handles slot overrides plus reactive permissions', async () => {
    const view = mountActions({ 'resource-action': () => h('button', { type: 'button', 'data-resource-action': '' }, 'Import') }, {
      actionLabels: { create: 'New Sale', view: 'Open Sale', edit: 'Change Sale', delete: 'Remove Sale' },
    })
    await flush()
    const createLink = view.find<HTMLAnchorElement>('a[href="/"]')!
    expect(view.find('[data-resource-action]')!.compareDocumentPosition(createLink) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(createLink.textContent).toContain('New Sale')
    expect(view.find<HTMLAnchorElement>('a[aria-label="Open Sale"]')?.getAttribute('href')).toBe('/records/1')
    expect(view.find<HTMLAnchorElement>('a[aria-label="Change Sale"]')?.getAttribute('href')).toBe('/records/1/edit')
    expect(view.find('button[aria-label="Remove Sale"]')).not.toBeNull()
    view.unmount()

    const noDelete = mountActions({}, { deleteRecord: undefined, recordIdentity: undefined })
    await flush()
    expect(noDelete.find('button[aria-label="Delete"]')).toBeNull()
    noDelete.unmount()

    let viewCan: ((op: string, r?: Record<string, unknown>) => boolean) | undefined
    const overridden = mountActions({
      'row-actions-view': (p: { can?: typeof viewCan }) => { viewCan = p.can; return h('span', { 'data-ov': 'view' }, 'V') },
      'row-actions-edit': () => h('span', { 'data-ov': 'edit' }, 'E'),
      'row-actions-delete': () => h('span', { 'data-ov': 'del' }, 'D'),
      'create-action': (p: { target: unknown }) => h('span', { 'data-ov': 'create' }, JSON.stringify(p.target)),
    })
    await flush()
    expect(viewCan?.('delete', { id: '1' })).toBe(true)
    expect(overridden.all('[data-ov]').map((n) => n.getAttribute('data-ov'))).toEqual(['create', 'view', 'edit', 'del'])
    expect(overridden.find('a[aria-label="View"], a[aria-label="Edit"], button[aria-label="Delete"]')).toBeNull()
    overridden.unmount()

    const createSlot = vi.fn(() => h('span', { 'data-ov': 'create' }, 'New sale'))
    const denied = mountActions({
      'row-actions-view': () => h('span', { 'data-ov': 'view' }, 'V'),
      'row-actions-delete': () => h('span', { 'data-ov': 'del' }, 'D'),
      'create-action': createSlot,
      'resource-action': () => h('span', { 'data-resource-action': '' }, 'Independent'),
    }, { can: () => false })
    await flush()
    expect(denied.all('[data-ov]')).toHaveLength(0)
    expect(denied.find('[data-resource-action]')).not.toBeNull()
    expect(createSlot).not.toHaveBeenCalled()
    denied.unmount()

    const canCreate = ref(false)
    const reactive = mountCore(defineComponent({
      setup: (_, { slots }) => () => h(ListView, { table: { ...baseTable, data: [] }, createRoute: { name: 'test-route' }, can: (op: string) => op !== 'create' || canCreate.value }, slots),
    }), {}, { slots: { 'create-action': () => h('span', { 'data-ov': 'create' }, 'New sale') } })
    await flush()
    expect(reactive.find('[data-ov="create"]')).toBeNull()
    canCreate.value = true
    await flush()
    expect(reactive.find('[data-ov="create"]')?.textContent).toBe('New sale')
    canCreate.value = false
    await flush()
    expect(reactive.find('[data-ov="create"]')).toBeNull()
    reactive.unmount()
  })

  it('guards native delete dialog reopen and custom delete slots after a post-write failure', async () => {
    const postWriteFail = () => Promise.reject(Object.assign(new Error('Refresh failed after deletion.'), { postWrite: true, retryable: false }))
    const serverDelete = vi.fn(postWriteFail)
    const nativeView = mountActions({}, { deleteRecord: serverDelete })
    await flush()
    nativeView.find<HTMLButtonElement>('button[aria-label="Delete"]')!.click()
    await flush()
    clickButton(dialog()!, 'Delete')
    await flush()
    expect(nativeView.text()).toContain('The delete may have completed. Check the record before trying again.')
    expect(findButton(dialog()!, 'Delete')?.disabled).toBe(true)

    clickButton(dialog()!, 'Cancel')
    await flush()
    nativeView.find<HTMLButtonElement>('button[aria-label="Delete"]')!.click()
    await flush()
    expect(findButton(dialog()!, 'Delete')?.disabled).toBe(true)
    findButton(dialog()!, 'Delete')?.click()
    await flush()
    expect(serverDelete).toHaveBeenCalledOnce()
    nativeView.unmount()

    let rowAction: { record: Record<string, unknown>; deleteRecord?: (r: Record<string, unknown>) => Promise<unknown>; deleteState: Record<string, unknown> } | undefined
    const customDelete = vi.fn(postWriteFail)
    const customView = mountActions({
      'row-actions-delete': (props) => {
        rowAction = props as typeof rowAction
        return h('button', { 'data-custom-delete': '', onClick: () => { if (rowAction?.deleteRecord) void rowAction.deleteRecord(rowAction.record).catch(() => undefined) } }, 'Delete')
      },
    }, { deleteRecord: customDelete })
    await flush()
    customView.find<HTMLButtonElement>('[data-custom-delete]')!.click()
    await flush()
    expect(rowAction?.deleteState).toMatchObject({ disabled: true, pending: false, error: { message: 'Refresh failed after deletion.', postWrite: true } })
    customView.find<HTMLButtonElement>('[data-custom-delete]')!.click()
    await flush()
    expect(customDelete).toHaveBeenCalledOnce()
    customView.unmount()
  })

  it('blocks a confirmed delete on refresh failure and clears it once recovery succeeds', async () => {
    const row: DeleteRow = { tenant: 'north', id: '1', name: 'First', reversed: false }
    const other: DeleteRow = { tenant: 'north', id: '2', name: 'Second', reversed: false }
    let reads = 0
    let pendingRead: ReturnType<typeof deferred<{ data: DeleteRow[] }>> | undefined
    const load = vi.fn(async () => (++reads === 1 ? { data: [row] } : pendingRead ? pendingRead.promise : Promise.reject(new Error('The list read failed.'))))
    const mounted = mountBoundDeleteList(load)

    await vi.waitFor(() => expect(mounted.view.text()).toContain('First'))
    await expect(mounted.actions().deleteRecord!(row)).rejects.toMatchObject({ writeOutcome: 'confirmed' })
    await vi.waitFor(() => expect(reads).toBe(2))
    expect(mounted.actions().deleteState(row)).toMatchObject({ disabled: true, error: { writeOutcome: 'confirmed' } })
    expect(mounted.actions().deleteState(other).disabled).toBe(false)

    await mounted.actions().deleteState(row).refresh!()
    expect(mounted.actions().deleteState(row).disabled).toBe(true)

    pendingRead = deferred<{ data: DeleteRow[] }>()
    const refresh = mounted.actions().deleteState(row).refresh!
    const retries = Promise.all([refresh(), refresh()])
    await vi.waitFor(() => expect(reads).toBe(4))
    pendingRead.resolve({ data: [row, other] })
    await retries
    expect(mounted.actions().deleteState(row)).toMatchObject({ disabled: false, pending: false })
    expect(mounted.run).toHaveBeenCalledOnce()
  })

  it('keeps pre-write errors retryable, blocks duplicate pending deletes, and retains per-row post-write blocks across replacement', async () => {
    const first: DeleteRow = { tenant: 'north', id: '1', name: 'First', reversed: false }
    const second: DeleteRow = { tenant: 'north', id: '2', name: 'Second', reversed: false }
    const rows = ref([first, second])
    const query = ref<QueryValues>({ page: 1, pageSize: 10 })
    const owner = ref('delete-outcome-resource')
    const pendingSecond = deferred<string>()
    let currentActions: ListViewSlotActions<DeleteRow> | undefined
    let refreshRows: (() => Promise<void>) | undefined
    let firstAttempts = 0
    const deleteRecord = vi.fn(async (record: DeleteRow) => {
      if (record.id !== '1') return pendingSecond.promise
      if (++firstAttempts === 1) throw new Error('Delete was rejected.')
      throw Object.assign(new Error('Refresh failed after deletion.'), { postWrite: true, retryable: false })
    })
    const view = mountCore(defineComponent({
      setup: () => () => h(ListView, {
        table: { schema: deleteRowSchema, columns: { name: {} }, resource: owner.value, query: query.value, load: async () => ({ data: rows.value }) },
        can: () => true,
        deleteRecord,
        recordIdentity: deleteIdentity,
      }, {
        collection: (s: CollectionSlotProps<DeleteRow> & { actions?: ListViewSlotActions<DeleteRow> }) => {
          currentActions = s.actions
          refreshRows = s.refresh
          return h('div', s.records.map((r) => h('span', { key: r.id }, r.name)))
        },
      }),
    }), {})
    await flush()

    await expect(currentActions!.deleteRecord!(first)).rejects.toMatchObject({ message: 'Delete was rejected.' })
    expect(currentActions!.deleteState(first)).toMatchObject({ disabled: false, pending: false })
    await expect(currentActions!.deleteRecord!(first)).rejects.toMatchObject({ postWrite: true })

    const replacedFirst = { ...first, name: 'First refreshed', reversed: true }
    rows.value = [replacedFirst, second]
    query.value = { page: 2, pageSize: 10 }
    await flush()
    await refreshRows!()
    await flush()
    expect(currentActions!.deleteState(replacedFirst)).toMatchObject({ disabled: true, error: { postWrite: true } })
    await expect(currentActions!.deleteRecord!(replacedFirst)).rejects.toMatchObject({ postWrite: true })

    const inflight = currentActions!.deleteRecord!(second)
    expect(currentActions!.deleteState(second)).toMatchObject({ disabled: true, pending: true })
    await expect(currentActions!.deleteRecord!(second)).rejects.toMatchObject({ message: 'A delete request is already in progress.' })

    owner.value = 'rebound-resource'
    await flush()
    expect(currentActions!.deleteState(second)).toMatchObject({ disabled: false, pending: false })
    pendingSecond.resolve('deleted')
    await expect(inflight).resolves.toBe('deleted')
    view.unmount()
  })

  it('ignores stale delete settlements after resource rebind without closing a new confirmation dialog', async () => {
    const request = deferred<unknown>()
    const row: DeleteRow = { tenant: 'north', id: '1', name: 'First', reversed: false }
    const load = vi.fn(async () => ({ data: [row] }))
    const mounted = mountBoundDeleteList(load, { collection: false, run: () => request.promise })

    await vi.waitFor(() => expect(mounted.view.text()).toContain('First'))
    mounted.view.find<HTMLButtonElement>('button[aria-label="Delete"]')!.click()
    await vi.waitFor(() => expect(dialog()).not.toBeNull())
    clickButton(dialog()!, 'Delete')
    await vi.waitFor(() => expect(mounted.run).toHaveBeenCalledOnce())

    mounted.setResource('replacement-delete-recovery')
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    mounted.view.find<HTMLButtonElement>('button[aria-label="Delete"]')!.click()
    await vi.waitFor(() => expect(dialog()).not.toBeNull())
    request.resolve(undefined)
    await flush()
    expect(dialog()).not.toBeNull()
    mounted.unmount()
  })
})
