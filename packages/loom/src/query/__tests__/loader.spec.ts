import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'
import { useLoader } from '../loader'
import { collectionKey, recordCacheKey, recordKey } from '../keys'
import { createPageReadiness } from '../readiness'
import { createFrameworkQueryClient, invalidateResourceData } from '../client'
import type { CollectionLoadContext, CollectionResult, RecordLoadContext } from '../../contracts'
import { deferred, flush, withApp } from './harness'

afterEach(() => vi.restoreAllMocks())

interface Role extends Record<string, unknown> {
  id: number
  name: string
}

const context = { query: {}, searchParameters: {} }

describe('internal loader', () => {
  it('tracks a reused loader during a new navigation even when it has cached data', async () => {
    const page = document.createElement('main')
    const readiness = createPageReadiness(page)
    const pending = deferred<CollectionResult<Role>>()
    const load = vi.fn<() => Promise<CollectionResult<Role>>>()
      .mockResolvedValueOnce({ data: [{ id: 1, name: 'Admin' }] })
      .mockImplementationOnce(() => pending.promise)
    readiness.begin()
    const { result, app } = withApp(() => useLoader<CollectionLoadContext, CollectionResult<Role>>({
      key: collectionKey({ resource: 'readiness' }),
      context,
      load,
    }), { readiness, queryClient: createFrameworkQueryClient({ retry: 0 }) })
    try {
      readiness.settle()
      await vi.waitFor(() => expect(page.dataset.pageState).toBe('ready'))

      readiness.begin()
      readiness.settle()
      const refresh = result.refresh().catch((error: unknown) => error)
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      })
      expect(page.dataset.pageState).toBe('loading')

      pending.reject(new Error('Could not load roles.'))
      expect(await refresh).toMatchObject({ message: 'Could not load roles.' })
      await vi.waitFor(() => expect(page.dataset.pageState).toBe('error'))
      expect(page.dataset.pageError).toBe('Could not load roles.')
    } finally {
      app.unmount()
    }
  })

  it('supports synchronous loads, external data without loading, and rejects both together', async () => {
    const syncApp = withApp(() =>
      useLoader<CollectionLoadContext, CollectionResult<Role>>({
        key: collectionKey({ resource: 'roles' }),
        context,
        load: () => ({ data: [{ id: 1, name: 'Admin' }] }),
      }),
    )
    await flush()
    expect(syncApp.result.data.value?.data).toEqual([{ id: 1, name: 'Admin' }])
    syncApp.app.unmount()

    const externalApp = withApp(() =>
      useLoader<CollectionLoadContext, CollectionResult<Role>>({
        key: collectionKey({ resource: 'roles' }),
        context,
        load: undefined,
        data: { data: [{ id: 9, name: 'Static' }] },
      }),
    )
    await flush()
    expect(externalApp.result.data.value?.data).toEqual([{ id: 9, name: 'Static' }])
    externalApp.app.unmount()

    expect(() =>
      withApp(() =>
        useLoader<CollectionLoadContext, CollectionResult<Role>>({
          key: collectionKey({ resource: 'roles' }),
          context,
          load: () => ({ data: [] }),
          data: { data: [] },
        }),
      ),
    ).toThrow('`data` and `load` are alternatives')
  })

  it('deduplicates loads sharing a key and separates caches for distinct keys', async () => {
    const load = vi.fn(async ({ query }: CollectionLoadContext) => ({ data: [{ id: Number(query.page ?? 1), name: 'Role' }] }))
    const queryClient = createFrameworkQueryClient()

    const { app } = withApp(
      () => ({
        first: useLoader<CollectionLoadContext, CollectionResult<Role>>({
          key: collectionKey({ resource: 'roles', query: { page: 1 } }),
          context: { query: { page: 1 }, searchParameters: {} },
          load: (loadContext) => load(loadContext),
        }),
        duplicate: useLoader<CollectionLoadContext, CollectionResult<Role>>({
          key: collectionKey({ resource: 'roles', query: { page: 1 } }),
          context: { query: { page: 1 }, searchParameters: {} },
          load: (loadContext) => load(loadContext),
        }),
        secondPage: useLoader<CollectionLoadContext, CollectionResult<Role>>({
          key: collectionKey({ resource: 'roles', query: { page: 2 } }),
          context: { query: { page: 2 }, searchParameters: {} },
          load,
        }),
      }),
      { queryClient },
    )
    await flush(8)

    expect(load).toHaveBeenCalledTimes(2)
    app.unmount()
  })

  it('aborts and suppresses stale errors when key changes or the last observer unmounts', async () => {
    const id = ref('old')
    const keyPending = deferred<Role | undefined>()
    const unmountPending = deferred<CollectionResult<Role>>()
    const signals: (AbortSignal | undefined)[] = []
    const toastError = vi.spyOn(toast, 'error').mockImplementation(() => '')

    const recordApp = withApp(() => useLoader<RecordLoadContext, Role | undefined>({
      key: computed(() => recordKey({ resource: 'roles', id: id.value, variant: 'display' })),
      context: computed(() => ({ id: id.value, searchParameters: {} })),
      load: ({ id: currentId, signal }) => {
        signals.push(signal)
        return currentId === 'old' ? keyPending.promise : Promise.resolve({ id: 2, name: 'Current' })
      },
    }))
    await flush(8)
    expect(signals[0]).toBeInstanceOf(AbortSignal)
    expect(signals[0]?.aborted).toBe(false)

    id.value = 'new'
    await flush(8)
    keyPending.reject(new Error('The old record failed.'))
    await flush(8)
    expect(signals[0]?.aborted).toBe(true)
    expect(recordApp.result.data.value).toEqual({ id: 2, name: 'Current' })
    expect(recordApp.result.error.value).toBeUndefined()
    recordApp.app.unmount()

    let unmountSignal: AbortSignal | undefined
    const abandoned = withApp(() => useLoader<CollectionLoadContext, CollectionResult<Role>>({
      key: collectionKey({ resource: 'roles', namespace: 'abandoned' }),
      context,
      load: ({ signal }) => {
        unmountSignal = signal
        return unmountPending.promise
      },
    }))
    await flush(6)
    abandoned.app.unmount()
    unmountPending.reject(new Error('The abandoned page failed.'))
    await flush(8)

    expect(unmountSignal?.aborted).toBe(true)
    expect(toastError).not.toHaveBeenCalled()
  })

  it('keeps a shared read relevant to the observer that still owns its key', async () => {
    const page = ref(1)
    const pending = deferred<CollectionResult<Role>>()
    const toastError = vi.spyOn(toast, 'error').mockImplementation(() => '')
    const queryClient = createFrameworkQueryClient({ retry: 0 })
    const load = vi.fn(({ query }: CollectionLoadContext) => query.page === 1
      ? pending.promise
      : Promise.resolve({ data: [{ id: 2, name: 'Current' }] }))
    const { result, app } = withApp(() => ({
      current: useLoader<CollectionLoadContext, CollectionResult<Role>>({
        key: computed(() => collectionKey({ resource: 'roles', query: { page: page.value } })),
        context: computed(() => ({ query: { page: page.value }, searchParameters: {} })),
        load,
      }),
      shared: useLoader<CollectionLoadContext, CollectionResult<Role>>({
        key: collectionKey({ resource: 'roles', query: { page: 1 } }),
        context: { query: { page: 1 }, searchParameters: {} },
        load,
      }),
    }), { queryClient })
    await flush(8)

    page.value = 2
    await flush(8)
    pending.reject(new Error('The shared page failed.'))
    await vi.waitFor(() => expect(result.shared.error.value?.message).toBe('The shared page failed.'))

    expect(result.current.data.value?.data).toEqual([{ id: 2, name: 'Current' }])
    expect(result.current.error.value).toBeUndefined()
    expect(toastError).toHaveBeenCalledExactlyOnceWith('The shared page failed.')
    app.unmount()
  })

  it('skips disabled reads, reports once enabled, and suppresses errors after becoming inactive', async () => {
    const enabled = ref(false)
    let calls = 0
    const pending = deferred<CollectionResult<Role>>()
    const load = vi.fn(() => {
      calls += 1
      return calls === 1 ? Promise.reject(new Error('Backend refused.')) : pending.promise
    })
    const toastError = vi.spyOn(toast, 'error').mockImplementation(() => '')
    const queryClient = createFrameworkQueryClient({ retry: 0 })
    const { result, app } = withApp(() => useLoader<CollectionLoadContext, CollectionResult<Role>>({
      key: collectionKey({ resource: 'roles', namespace: 'toggle-enabled' }),
      context,
      enabled,
      load,
    }), { queryClient })
    await flush(8)
    expect(load).not.toHaveBeenCalled()
    expect(toastError).not.toHaveBeenCalled()

    enabled.value = true
    await vi.waitFor(() => expect(result.error.value?.message).toBe('Backend refused.'))
    expect(toastError).toHaveBeenCalledExactlyOnceWith('Backend refused.')

    const refreshing = result.refresh().catch(() => undefined)
    await vi.waitFor(() => expect(calls).toBe(2))
    enabled.value = false
    await flush(6)
    pending.reject(new Error('The inactive read failed.'))
    await refreshing
    await flush(8)

    expect(result.error.value).toBeUndefined()
    expect(toastError).toHaveBeenCalledOnce()
    app.unmount()
  })

  it('normalizes and deduplicates terminal failure toasts across shared observers, remount, and refresh', async () => {
    const load = vi.fn(async () => {
      throw new Error('Backend refused.')
    })
    const toastError = vi.spyOn(toast, 'error').mockImplementation(() => '')
    const queryClient = createFrameworkQueryClient({ retry: 1 })
    queryClient.setDefaultOptions({ queries: { retry: 1, retryDelay: 0, retryOnMount: false } })
    const adapters = {
      data: { normalizeError: (error: unknown) => ({ message: `normalized: ${error instanceof Error ? error.message : String(error)}` }) },
    }
    const first = withApp(
      () => ({
        first: useLoader<CollectionLoadContext, CollectionResult<Role>>({ key: collectionKey({ resource: 'roles' }), context, load }),
        second: useLoader<CollectionLoadContext, CollectionResult<Role>>({ key: collectionKey({ resource: 'roles' }), context, load }),
      }),
      { queryClient, adapters },
    )
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2))

    expect(first.result.first.error.value?.message).toBe('normalized: Backend refused.')
    expect(first.result.second.error.value?.message).toBe('normalized: Backend refused.')
    expect(toastError).toHaveBeenCalledExactlyOnceWith('normalized: Backend refused.')
    first.app.unmount()

    const remounted = withApp(() => useLoader<CollectionLoadContext, CollectionResult<Role>>({
      key: collectionKey({ resource: 'roles' }),
      context,
      load,
    }), { queryClient, adapters })
    await flush(8)
    expect(load).toHaveBeenCalledTimes(2)
    expect(remounted.result.error.value?.message).toBe('normalized: Backend refused.')
    expect(toastError).toHaveBeenCalledOnce()

    await expect(remounted.result.refresh()).rejects.toThrow('Backend refused.')
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(4))
    expect(toastError).toHaveBeenCalledTimes(2)
    remounted.app.unmount()
  })

  it('reports terminal failures on the framework-created query client', async () => {
    const toastError = vi.spyOn(toast, 'error').mockImplementation(() => '')
    const { result, app } = withApp(() => useLoader<CollectionLoadContext, CollectionResult<Role>>({
      key: collectionKey({ resource: 'created-client' }),
      context,
      load: async () => { throw new Error('Created client read failed.') },
    }), { adapters: { queryDefaults: { retry: 0 } } })
    await vi.waitFor(() => expect(result.error.value?.message).toBe('Created client read failed.'))

    expect(toastError).toHaveBeenCalledExactlyOnceWith('Created client read failed.')
    app.unmount()
  })

  it('invalidates matching list and detail caches without refetching unrelated resources', async () => {
    const listLoad = vi.fn(async () => ({ data: [{ id: 1, name: 'Admin' }] }))
    const detailLoad = vi.fn(async () => ({ id: 1, name: 'Admin' }))
    const unrelatedLoad = vi.fn(async () => ({ data: [] }))
    const queryClient = createFrameworkQueryClient({ staleTime: 0 })

    const { app } = withApp(
      () => ({
        list: useLoader<CollectionLoadContext, CollectionResult<Role>>({
          key: collectionKey({ resource: 'roles', query: {}, searchParameters: {} }),
          context,
          load: listLoad,
        }),
        detail: useLoader({
          key: recordCacheKey('roles', 1, 'display', undefined, {}),
          context: { id: 1, searchParameters: {} },
          load: detailLoad,
        }),
        users: useLoader<CollectionLoadContext, CollectionResult<Role>>({
          key: collectionKey({ resource: 'users' }),
          context,
          load: unrelatedLoad,
        }),
      }),
      { queryClient },
    )
    await flush(8)
    expect(listLoad).toHaveBeenCalledTimes(1)
    expect(detailLoad).toHaveBeenCalledTimes(1)

    await invalidateResourceData(queryClient, { resource: 'roles' })
    await flush(8)
    expect(listLoad).toHaveBeenCalledTimes(2)
    expect(detailLoad).toHaveBeenCalledTimes(2)
    expect(unrelatedLoad).toHaveBeenCalledTimes(1)

    await invalidateResourceData(queryClient, { resource: 'roles', id: 1 })
    await flush(8)
    expect(listLoad).toHaveBeenCalledTimes(3)
    expect(detailLoad).toHaveBeenCalledTimes(3)
    expect(unrelatedLoad).toHaveBeenCalledTimes(1)
    app.unmount()
  })

  it('waits for all same-prefix invalidated siblings, reports failures when another is canceled, and suppresses toasts when requested', async () => {
    const queryClient = createFrameworkQueryClient({ retry: 0, staleTime: 0 })
    const firstRefresh = deferred<CollectionResult<Role>>()
    const detailRefresh = deferred<Role | undefined>()
    const listKey = collectionKey({ resource: 'roles', namespace: 'first' })
    const detailKey = recordCacheKey('roles', 1, 'display', undefined, {})
    let listCalls = 0
    let detailCalls = 0
    let listSignal: AbortSignal | undefined
    const toastError = vi.spyOn(toast, 'error').mockImplementation(() => '')

    const { result, app } = withApp(() => ({
      list: useLoader<CollectionLoadContext, CollectionResult<Role>>({
        key: listKey,
        context,
        load: ({ signal }) => {
          listCalls += 1
          if (listCalls === 1) return Promise.resolve({ data: [{ id: 1, name: 'First' }] })
          listSignal = signal
          return firstRefresh.promise
        },
      }),
      detail: useLoader<RecordLoadContext, Role | undefined>({
        key: detailKey,
        context: { id: 1, searchParameters: {} },
        load: () => {
          detailCalls += 1
          if (detailCalls === 1) return Promise.resolve({ id: 1, name: 'Admin' })
          return detailRefresh.promise
        },
      }),
    }), { queryClient })
    await vi.waitFor(() => {
      expect(result.list.data.value?.data[0]?.name).toBe('First')
      expect(result.detail.data.value?.name).toBe('Admin')
    })

    let settled = false
    const invalidation = invalidateResourceData(queryClient, { resource: 'roles' }, true).then(
      () => ({ status: 'resolved' as const }),
      (error: unknown) => ({ status: 'rejected' as const, error }),
    ).finally(() => { settled = true })
    await vi.waitFor(() => {
      expect(listCalls).toBe(2)
      expect(detailCalls).toBe(2)
    })

    await queryClient.cancelQueries({ queryKey: listKey, exact: true })
    firstRefresh.resolve({ data: [] })
    await flush(6)
    expect(listSignal?.aborted).toBe(true)
    expect(settled).toBe(false)
    expect(toastError).not.toHaveBeenCalled()

    detailRefresh.reject(new Error('The detail read failed.'))
    const outcome = await invalidation
    expect(outcome).toMatchObject({ status: 'rejected', error: { message: 'The detail read failed.' } })
    expect(toastError).not.toHaveBeenCalled()
    app.unmount()
  })
})
