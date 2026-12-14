import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, ref, type App } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { z } from 'zod/v4'
import LookupInput from '../form-inputs/LookupInput.vue'
import { defineTable } from '../../../tables/defineTable'
import type { TableColumnContext } from '../../../tables/contracts'
import type { Source } from '../../../resources/source'
import type { CollectionLoadContext, CollectionResult, Load, RecordIdentity, RecordLoadContext } from '../../../contracts'
import { deferred } from '../../core/__tests__/harness'
import { FrameworkPlugin } from '../../../adapters/plugin'
import { createFrameworkQueryClient } from '../../../query/client'
import { defineResource } from '../../../resources/defineResource'
import { useResource } from '../../../resources/useResource'

const apps: App[] = []
const optionSchema = z.object({ id: z.string(), name: z.string() })
type Option = z.output<typeof optionSchema>
const table = defineTable({ schema: optionSchema, columns: { name: {} } })
const options: Option[] = [{ id: 'one', name: 'Option one' }, { id: 'two', name: 'Option two' }]

function mountLookup(mountOptions: {
  model?: unknown
  table?: Record<string, unknown>
  context?: Record<string, unknown>
  namespace?: string
  queryClient?: ReturnType<typeof createFrameworkQueryClient>
  loadDetail?: Load<RecordLoadContext & { id: RecordIdentity }, Option>
  source?: Source<CollectionLoadContext, CollectionResult<Option>>
  load?: Load<CollectionLoadContext, CollectionResult<Option>>
  data?: readonly Option[]
  searchParameters?: Record<string, unknown>
  placeholder?: string
  disabled?: boolean
  multi?: boolean
  closed?: boolean
}) {
  const model = ref(mountOptions.model ?? null)
  const props = ref<Record<string, unknown>>({
    ...(mountOptions.source ? { source: mountOptions.source } : mountOptions.load ? { load: mountOptions.load } : { data: mountOptions.data ?? options }),
    searchParameters: mountOptions.searchParameters ?? {},
    namespace: mountOptions.namespace,
    context: mountOptions.context,
    pick: 'id',
    view: 'name',
    disabled: mountOptions.disabled,
    multi: mountOptions.multi,
    placeholder: mountOptions.placeholder,
    loadDetail: mountOptions.loadDetail,
  })
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp(defineComponent({
    setup: () => () => h(LookupInput, {
      table: (mountOptions.table ?? table) as typeof table,
      ...props.value,
      modelValue: model.value,
      'onUpdate:modelValue': (value: unknown) => { model.value = value },
    }),
  }))
  app.use(createRouter({ history: createMemoryHistory(), routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }] }))
  app.use(FrameworkPlugin, { queryClient: mountOptions.queryClient ?? createFrameworkQueryClient({ retry: 0, staleTime: Infinity }) })
  app.config.idPrefix = `lookup-${apps.length}`
  app.mount(host)
  apps.push(app)
  const trigger = host.querySelector<HTMLButtonElement>('button')!
  if (!mountOptions.closed) trigger.click()
  const content = () => document.getElementById(trigger.getAttribute('aria-controls') ?? '')
  return {
    host,
    app,
    trigger,
    open: () => trigger.click(),
    model,
    setModel: (value: unknown) => { model.value = value },
    setProps: (value: Record<string, unknown>) => { props.value = { ...props.value, ...value } },
    setSearchParameters: (value: Record<string, unknown>) => { props.value = { ...props.value, searchParameters: value } },
    display: () => trigger.textContent?.trim(),
    content,
    rows: () => [...(content()?.querySelectorAll<HTMLElement>('tbody tr') ?? [])],
    row: (index: number) => content()?.querySelectorAll<HTMLElement>('tbody tr')[index]!,
    rowNamed: (name: string) => [...(content()?.querySelectorAll<HTMLElement>('tbody tr') ?? [])].find((entry) => entry.textContent?.includes(name)),
    previewRows: () => [...host.querySelectorAll<HTMLElement>('tbody tr')],
    save: () => [...(content()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((button) => button.textContent?.includes('Save'))!,
    closeButton: () => [...(content()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((button) => button.getAttribute('aria-label') === 'Close'),
  }
}

async function flush(times = 4) {
  for (let attempt = 0; attempt < times; attempt += 1) {
    await Promise.resolve()
    await nextTick()
  }
}

afterEach(() => {
  vi.useRealTimers()
  apps.splice(0).forEach((app) => app.unmount())
  document.body.innerHTML = ''
})

describe('LookupInput selection and dialog behavior', () => {
  it('shares resource reads, isolates scopes and actions, and refreshes through the resource owner', async () => {
    let name = 'Before'
    const load = vi.fn(async () => ({ data: [{ id: 'one', name }] }))
    const otherLoad = vi.fn(async () => ({ data: [{ id: 'other', name: 'Other action' }] }))
    const resource = defineResource({ key: 'lookup-sharing', identity: (record: Option) => record.id })
    const dataset = { key: resource.key, operation: 'dataset', load }
    const otherAction = { key: resource.key, operation: 'other', load: otherLoad }
    const queryClient = createFrameworkQueryClient({ retry: 0, staleTime: Infinity })
    const first = mountLookup({ model: null, source: dataset, queryClient })
    const second = mountLookup({ model: null, source: dataset, queryClient })
    const isolated = mountLookup({
      model: null,
      source: dataset,
      searchParameters: { tenant: 'isolated' },
      queryClient,
    })
    const other = mountLookup({
      model: null,
      source: otherAction,
      searchParameters: { tenant: 'isolated' },
      queryClient,
    })

    await vi.waitFor(() => {
      expect(first.row(0)?.textContent).toContain('Before')
      expect(second.row(0)?.textContent).toContain('Before')
      expect(isolated.row(0)?.textContent).toContain('Before')
      expect(other.row(0)?.textContent).toContain('Other action')
    })
    expect(load).toHaveBeenCalledTimes(2)
    expect(otherLoad).toHaveBeenCalledOnce()

    name = 'After'
    await first.app.runWithContext(() => useResource(resource)).invalidate()
    await vi.waitFor(() => {
      expect(first.row(0)?.textContent).toContain('After')
      expect(second.row(0)?.textContent).toContain('After')
      expect(isolated.row(0)?.textContent).toContain('After')
    })
    expect(load).toHaveBeenCalledTimes(4)
  })

  it('loads options once when opened and hydrates the selected label while closed', async () => {
    const load = vi.fn(async () => ({ data: options, meta: { total: 2, page: 1, pageSize: 5 } }))
    const view = mountLookup({ model: 'one', load, loadDetail: async () => options[0]!, searchParameters: { parentId: 'parent' }, closed: true })
    await vi.waitFor(() => expect(view.display()).toBe('Option one'))
    expect(load).not.toHaveBeenCalled()

    view.open()
    await vi.waitFor(() => expect(view.row(0)?.textContent).toContain('Option one'))
    expect(load).toHaveBeenCalledOnce()
    expect(load).toHaveBeenCalledWith({
      query: { page: 1, pageSize: 5 },
      searchParameters: { parentId: 'parent' },
      signal: expect.any(AbortSignal),
    })
  })

  it('cancels stale option loads when contextual search parameters change', async () => {
    let resolveFirst!: (result: CollectionResult<Option>) => void
    let firstSignal: AbortSignal | undefined
    const first = new Promise<CollectionResult<Option>>((resolve) => { resolveFirst = resolve })
    const load = vi.fn(({ searchParameters, signal }: CollectionLoadContext) => {
      if (searchParameters?.parentId === 'first') {
        firstSignal = signal
        return first
      }
      return Promise.resolve({ data: [options[1]!], meta: { total: 1, page: 1, pageSize: 5 } })
    })
    const view = mountLookup({ model: null, load, searchParameters: { parentId: 'first' } })
    await flush()

    view.setSearchParameters({ parentId: 'second' })
    await flush()
    resolveFirst({ data: [options[0]!], meta: { total: 1, page: 1, pageSize: 5 } })
    await flush()

    expect(firstSignal?.aborted).toBe(true)
    expect(view.row(0)?.textContent).toContain('Option two')
  })

  it('emits selected multi records without scalar conversion', async () => {
    const view = mountLookup({ model: null, multi: true })

    await flush()
    view.row(0).click()
    view.save().click()
    await flush()

    expect(view.model.value).toEqual([options[0]])
    expect(view.display()).toBe('Option one')
    expect(view.previewRows()[0]?.textContent).toContain('Option one')
  })

  it('keeps initial multi records and does not hydrate them as scalar IDs', async () => {
    const loadDetail = vi.fn(async ({ id }) => options.find((item) => item.id === id))
    const view = mountLookup({ model: [options[0]], multi: true, loadDetail })
    await flush()

    expect(loadDetail).not.toHaveBeenCalled()
    expect(view.display()).toBe('Option one')
    expect(view.previewRows()[0]?.textContent).toContain('Option one')
  })

  it('preserves multi-selection records without display-only fields', async () => {
    const selection = [{ id: 'one' }]
    const view = mountLookup({ model: selection, multi: true })
    await flush()

    expect(view.model.value).toEqual(selection)
    expect(view.display()).toBe('1 Selected')
    expect(view.previewRows()).toHaveLength(1)
  })

  it('selects a named record through the dialog, closes it, and keeps the label without loadDetail', async () => {
    const loadDetail = vi.fn(async () => options[0]!)
    const view = mountLookup({ model: null, loadDetail, closed: true })
    await flush()
    expect(view.display()).toBe('Select')

    view.open()
    await flush()
    expect(view.content()?.querySelector('table')).not.toBeNull()
    expect(view.content()?.textContent).toContain('Select record')
    expect(view.content()?.textContent).toContain('Choose a record from the list to fill this field.')

    view.rowNamed('Option two')!.click()
    await flush()
    view.save().click()
    await flush()

    expect(view.model.value).toBe('two')
    expect(view.display()).toBe('Option two')
    expect(loadDetail).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(document.body.querySelector('[role="dialog"]')).toBeNull())
  })

  it('keeps nested table context ahead of LookupInput context', async () => {
    type LookupContext = { workspaceId: string }
    const contextualTable = {
      ...defineTable({
        schema: optionSchema,
        columns: {
          name: ({ context }: TableColumnContext<LookupContext>) => ({ read: () => context.workspaceId }),
        },
      }),
      context: { workspaceId: 'Table local' },
    }
    const view = mountLookup({
      table: contextualTable,
      context: { workspaceId: 'Input outer' },
      closed: true,
    })
    await flush()

    view.open()
    await flush()

    expect(view.content()?.textContent).toContain('Table local')
    expect(view.content()?.textContent).not.toContain('Input outer')
  })

  it('does not open or change the model while disabled', async () => {
    const view = mountLookup({ disabled: true, multi: true, model: [options[0]], closed: true })
    await flush()

    expect(view.host.textContent).toContain('Option one')
    expect(view.host.querySelector('[aria-label="Remove selected record"]')).toBeNull()
    view.open()
    await flush()

    expect(document.body.querySelector('[role="dialog"]')).toBeNull()
    expect(view.model.value).toEqual([options[0]])
  })

  it('renders pagination from explicit source metadata', async () => {
    const view = mountLookup({
      load: () => ({
        data: options,
        meta: { total: 11, page: 1, pageSize: 5, totalPage: 3 },
      }),
    })
    await flush()

    expect(view.content()?.textContent).toContain('1 / 3')
    expect(view.content()?.textContent).toContain('Showing data 1–2 out of 11')
  })

  it('hydrates an initial scalar ID through optional loadDetail', async () => {
    const detail = deferred<Option>()
    const loadDetail = vi.fn(() => detail.promise)
    const view = mountLookup({ model: 'one', loadDetail })
    await flush()

    expect(view.display()).toBe('1 Selected')
    detail.resolve(options[0]!)
    await flush()

    expect(loadDetail).toHaveBeenCalledWith(expect.objectContaining({
      id: 'one',
      searchParameters: {},
      signal: expect.any(AbortSignal),
    }))
    expect(view.display()).toBe('Option one')
  })

  it('uses an incoming object label without loadDetail', async () => {
    const loadDetail = vi.fn(async () => options[0]!)
    const view = mountLookup({ model: options[0], loadDetail })
    await flush()

    expect(view.display()).toBe('Option one')
    expect(loadDetail).not.toHaveBeenCalled()
  })

  it('falls back to Selected when scalar hydration is unavailable', async () => {
    const view = mountLookup({ model: 'one' })
    await flush()

    expect(view.display()).toBe('1 Selected')
  })

  it('uses placeholder for an empty selection', async () => {
    const view = mountLookup({ model: null, placeholder: 'Choose option' })
    await flush()

    expect(view.display()).toBe('Choose option')
  })

  it('treats an empty string as an empty selection', async () => {
    const loadDetail = vi.fn(async () => options[0]!)
    const view = mountLookup({ model: '', placeholder: 'Choose option', loadDetail })
    await flush()

    expect(view.display()).toBe('Choose option')
    expect(loadDetail).not.toHaveBeenCalled()
  })

  it('hydrates a different external scalar ID', async () => {
    const loadDetail = vi.fn(async ({ id }) => options.find((item) => item.id === id))
    const view = mountLookup({ model: 'one', loadDetail })
    await flush()
    expect(view.display()).toBe('Option one')

    view.setModel('two')
    await flush()

    expect(loadDetail).toHaveBeenCalledTimes(2)
    expect(view.display()).toBe('Option two')
  })

  it('keeps a cleared staged choice when hydration resolves', async () => {
    const detail = deferred<Option>()
    const view = mountLookup({ model: 'one', loadDetail: () => detail.promise })
    await flush()

    view.row(0).click()
    detail.resolve(options[0]!)
    await flush()
    view.save().click()
    await flush()

    expect(view.model.value).toBeNull()
    expect(view.display()).toBe('Select')
  })

  it('keeps a new staged row when committed detail hydration finishes later', async () => {
    const detail = deferred<Option>()
    const view = mountLookup({ model: 'one', loadDetail: () => detail.promise })
    await flush()

    view.rowNamed('Option two')!.click()
    await flush()
    detail.resolve(options[0]!)
    await flush()
    view.save().click()
    await flush()

    expect(view.model.value).toBe('two')
    expect(view.display()).toBe('Option two')
  })

  it('aborts canceled staging and hydrates the committed value after reopening', async () => {
    const firstDetail = deferred<Option>()
    const secondDetail = deferred<Option>()
    const signals: AbortSignal[] = []
    const loadDetail = ({ signal }: RecordLoadContext & { id: RecordIdentity }) => {
      signals.push(signal)
      return signals.length === 1 ? firstDetail.promise : secondDetail.promise
    }
    const view = mountLookup({ model: 'one', loadDetail })
    await flush()

    view.rowNamed('Option two')!.click()
    await flush()
    const close = view.closeButton()
    if (!close) throw new Error('Lookup dialog did not render its close action.')
    close.click()
    await flush()
    expect(signals[0]?.aborted).toBe(true)

    view.open()
    await flush()
    expect(signals).toHaveLength(2)
    secondDetail.resolve(options[0]!)
    await flush()
    expect(view.display()).toBe('Option one')
    view.save().click()
    await flush()

    expect(view.model.value).toBe('one')
  })

  it('keeps a parent replacement when older detail and staged work resolve', async () => {
    const firstDetail = deferred<Option>()
    const secondDetail = deferred<Option>()
    const loadDetail = vi.fn(({ id }: RecordLoadContext & { id: RecordIdentity }) => id === 'one' ? firstDetail.promise : secondDetail.promise)
    const view = mountLookup({
      model: 'one',
      data: [...options, { id: 'three', name: 'Option three' }],
      loadDetail,
    })
    await flush()

    view.rowNamed('Option three')!.click()
    await flush()
    view.setModel('two')
    await flush()
    firstDetail.resolve(options[0]!)
    secondDetail.resolve(options[1]!)
    await flush()
    view.save().click()
    await flush()

    expect(view.model.value).toBe('two')
    expect(view.display()).toBe('Option two')
    expect(loadDetail.mock.calls.map(([context]) => context.id)).toEqual(['one', 'two'])
  })

  it('revalidates an already displayed scalar under the new remote context', async () => {
    const loadDetail = vi.fn(async ({ id }: RecordLoadContext & { id: RecordIdentity }) => options.find((item) => item.id === id))
    const view = mountLookup({
      model: 'one',
      load: async () => ({ data: options, meta: { total: 2, page: 1, pageSize: 5 } }),
      loadDetail,
      closed: true,
    })
    await flush()
    expect(view.display()).toBe('Option one')

    view.setSearchParameters({ divisionId: 'south' })
    await flush()

    expect(loadDetail).toHaveBeenCalledTimes(2)
    expect(loadDetail.mock.calls[1]?.[0].searchParameters).toEqual({ divisionId: 'south' })
    expect(view.model.value).toBe('one')
  })

  it('clears a remote scalar when new-context detail is missing or mismatched', async () => {
    const missing = mountLookup({
      model: 'one',
      load: async () => ({ data: options, meta: { total: 2, page: 1, pageSize: 5 } }),
      loadDetail: async ({ searchParameters }) => searchParameters?.divisionId ? undefined : options[0],
      closed: true,
    })
    await flush()
    missing.setSearchParameters({ divisionId: 'south' })
    await flush()
    expect(missing.model.value).toBeNull()

    const mismatched = mountLookup({
      model: 'one',
      load: async () => ({ data: options, meta: { total: 2, page: 1, pageSize: 5 } }),
      loadDetail: async ({ searchParameters }) => searchParameters?.divisionId ? options[1] : options[0],
      closed: true,
    })
    await flush()
    mismatched.setSearchParameters({ divisionId: 'south' })
    await flush()
    expect(mismatched.model.value).toBeNull()
  })

  it('preserves a scalar when new-context detail fails and exposes the error', async () => {
    const loadDetail = async ({ searchParameters }: RecordLoadContext & { id: RecordIdentity }) => {
      if (searchParameters?.divisionId) throw new Error('Detail unavailable')
      return options[0]
    }
    const view = mountLookup({
      model: 'one',
      load: async () => ({ data: options, meta: { total: 2, page: 1, pageSize: 5 } }),
      loadDetail,
      closed: true,
    })
    await flush()

    view.setSearchParameters({ divisionId: 'south' })
    await flush()
    view.open()
    await flush()

    expect(view.model.value).toBe('one')
    expect(view.content()?.querySelector('[role="alert"]')?.textContent).toContain('Detail unavailable')
  })

  it('clears remote selections without detail and clears remote multi selections on context changes', async () => {
    const single = mountLookup({
      model: 'one',
      load: async () => ({ data: options, meta: { total: 2, page: 1, pageSize: 5 } }),
      closed: true,
    })
    await flush()
    single.setSearchParameters({ divisionId: 'south' })
    await flush()
    expect(single.model.value).toBeNull()

    const multi = mountLookup({
      model: [options[0]],
      multi: true,
      load: async () => ({ data: options, meta: { total: 2, page: 1, pageSize: 5 } }),
      closed: true,
    })
    await flush()
    multi.setSearchParameters({ divisionId: 'south' })
    await flush()
    expect(multi.model.value).toEqual([])
  })

  it('prunes static multi values by identity and retains the selected record', async () => {
    const first = { ...options[0]!, note: 'remove' }
    const second = { ...options[1]!, note: 'keep' }
    const view = mountLookup({ model: [first, second], multi: true, closed: true })
    await flush()

    view.setProps({ data: [options[1]] })
    await flush()

    expect(view.model.value).toEqual([second])
    expect(view.model.value).toMatchObject([{ note: 'keep' }])
  })

  it('keeps or clears a static scalar by current data membership', async () => {
    const view = mountLookup({ model: 'one', closed: true })
    await flush()

    view.setProps({ data: [{ ...options[0]!, name: 'Updated option one' }] })
    await flush()
    expect(view.model.value).toBe('one')

    view.setProps({ data: [options[1]!] })
    await flush()
    expect(view.model.value).toBeNull()
  })

  it('keeps a parent supplied scalar when its external context changes in the same update', async () => {
    const view = mountLookup({
      model: 'one',
      load: async ({ searchParameters }) => ({
        data: searchParameters?.divisionId === 'south' ? [options[1]!] : [options[0]!],
        meta: { total: 1, page: 1, pageSize: 5 },
      }),
      loadDetail: async ({ id }) => options.find((item) => item.id === id),
      closed: true,
    })
    await flush()

    view.setSearchParameters({ divisionId: 'south' })
    view.setModel('two')
    await flush()

    expect(view.model.value).toBe('two')
  })

  it('does not invalidate committed values for internal dialog search changes', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const load = vi.fn(async ({ query }: CollectionLoadContext) => ({
      data: query.search ? [options[1]!] : options,
      meta: { total: query.search ? 1 : 2, page: 1, pageSize: 5 },
    }))
    const view = mountLookup({
      model: 'one',
      load,
      loadDetail: async ({ id }) => options.find((item) => item.id === id),
    })
    await flush()

    const search = view.content()?.querySelector<HTMLInputElement>('input[type="search"], input')
    if (!search) throw new Error('Lookup dialog did not render its search input.')
    search.value = 'two'
    search.dispatchEvent(new Event('input', { bubbles: true }))
    await vi.advanceTimersByTimeAsync(300)
    await flush()

    expect(load).toHaveBeenLastCalledWith(expect.objectContaining({
      query: expect.objectContaining({ search: 'two' }),
    }))
    expect(view.model.value).toBe('one')
  })

  it('revalidates source mode changes and keeps only one active source', async () => {
    const load = vi.fn(async () => ({ data: [options[1]!], meta: { total: 1, page: 1, pageSize: 5 } }))
    const view = mountLookup({ model: 'one', closed: true })
    await flush()

    view.setProps({ data: undefined, load })
    await flush()

    expect(load).not.toHaveBeenCalled()
    expect(view.model.value).toBeNull()
    view.open()
    await flush()
    expect(view.rowNamed('Option two')).toBeDefined()
    expect(load).toHaveBeenCalledOnce()
  })
})
