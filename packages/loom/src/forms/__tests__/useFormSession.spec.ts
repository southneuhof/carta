import { defineComponent, h, ref, shallowRef, type Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { toast } from 'vue-sonner'
import Form from '../../components/core/Form.vue'
import { deferred, flush, mountCore } from '../../components/core/__tests__/harness'
import ListView from '../../components/views/ListView.vue'
import { useResource } from '../../resources/useResource'
import { defineResource } from '../../resources/defineResource'
import { useFrameworkQueryClient } from '../../query/client'

const mounted: Array<ReturnType<typeof mountCore>> = []
const nameSchema = z.object({ name: z.string().min(1) })
const nameForm = { schema: nameSchema, fields: { name: { renderer: 'text' } }, initialData: { name: 'Ada' } }

function mount(component: Parameters<typeof mountCore>[0], props: Record<string, unknown> = {}, options?: Parameters<typeof mountCore>[2]) {
  const view = mountCore(component, props, options)
  mounted.push(view)
  return view
}

const fieldInput = (view: ReturnType<typeof mountCore>, key: string) => view.find<HTMLInputElement>(`[id$="-field-${key}"]`)!
const setText = (view: ReturnType<typeof mountCore>, key: string, value: string) => { const input = fieldInput(view, key); input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })) }
const exposedForm = (view: ReturnType<typeof mountCore>) => { const e = view.exposed(); return typeof e.form === 'object' && e.form !== null ? e.form as Record<string, unknown> : e }
const callExposed = (view: ReturnType<typeof mountCore>, name: string) => (exposedForm(view)[name] as () => void | Promise<void>)()

afterEach(() => {
  for (const view of mounted.splice(0)) view.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('useFormSession loading and identity', () => {
  it('applies a refreshed late load only to untouched keys and resets to the loaded baseline', async () => {
    const refreshResult = deferred<{ name: string; detail: string }>()
    let loadCalls = 0
    const view = mount(Form, {
      schema: z.object({ name: z.string(), detail: z.string() }),
      fields: { name: { renderer: 'text' }, detail: { renderer: 'text' } },
      load: vi.fn(() => (++loadCalls === 1 ? undefined : refreshResult.promise)),
      submit: async () => 'saved',
    })
    await flush(12)

    const refreshing = callExposed(view, 'refresh')
    setText(view, 'name', 'user edit')
    await flush()
    refreshResult.resolve({ name: 'loaded name', detail: 'loaded detail' })
    await refreshing
    await flush()
    expect([fieldInput(view, 'name').value, fieldInput(view, 'detail').value]).toEqual(['user edit', 'loaded detail'])

    await callExposed(view, 'reset')
    await flush()
    expect([fieldInput(view, 'name').value, fieldInput(view, 'detail').value]).toEqual(['loaded name', 'loaded detail'])
  })

  it('recomputes derived fields before submission and rejects non-converging derivations', async () => {
    const submitResult = vi.fn(async (value: { name: string; slug: string; url: string }) => value)
    const view = mount(Form, {
      schema: z.object({ name: z.string(), slug: z.string(), url: z.string() }),
      fields: {
        url: { renderer: 'text', behavior: { derived: ({ draft }: { draft: { slug?: string } }) => `/users/${draft.slug ?? ''}` } },
        name: { renderer: 'text' },
        slug: { renderer: 'text', behavior: { derived: ({ draft }: { draft: { name?: string | null } }) => draft.name?.trim().toLowerCase() ?? '' } },
      },
      initialData: { name: 'Ada', slug: 'manual' },
      submit: submitResult,
    })
    await flush(12)
    expect(fieldInput(view, 'slug').value).toBe('ada')
    expect(fieldInput(view, 'slug').disabled).toBe(true)

    setText(view, 'name', ' Grace ')
    await flush()
    await callExposed(view, 'submit')
    expect(submitResult).toHaveBeenCalledWith({ name: ' Grace ', slug: 'grace', url: '/users/grace' }, expect.objectContaining({ context: {} }))

    const update = vi.fn()
    expect(() => mount(Form, {
      schema: z.object({ counter: z.number() }),
      modelValue: { counter: 0 },
      fields: { counter: { renderer: 'number', behavior: { derived: ({ value }: { value: number }) => value + 1 } } },
      'onUpdate:modelValue': update,
    })).toThrow('Form behavior did not converge')
    expect(update).not.toHaveBeenCalled()
  })

  it('keeps ordinary failures retryable but blocks every submit entry on uncertain post-write failures', async () => {
    let calls = 0
    const submit = vi.fn(async () => {
      if (++calls === 1) throw new Error('Rejected before write.')
      throw Object.assign(new Error('The write may have completed.'), { postWrite: true })
    })
    const submitted = vi.fn()
    const actionScopes: Array<Record<string, unknown>> = []
    const view = mount(Form, {
      ...nameForm, submit, onSubmitted: submitted,
      normalizeError: (error: unknown) => ({ message: error instanceof Error ? error.message : 'Failed', postWrite: Boolean((error as { postWrite?: boolean })?.postWrite), writeOutcome: 'confirmed', result: { id: 'spoofed' } }),
    }, {
      slots: { actions: (scope) => { actionScopes.push(scope); return h('button', { type: 'button', 'data-slot-submit': '', onClick: () => { void (scope.submit as () => Promise<void>)() } }, 'Save') } },
    })
    await flush()
    await callExposed(view, 'submit')
    expect(view.exposed().postWriteError).toBeUndefined()

    const form = view.find<HTMLFormElement>('form')!
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flush()
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await callExposed(view, 'submit')
    view.find<HTMLButtonElement>('[data-slot-submit]')?.click()
    await flush()

    expect(submit).toHaveBeenCalledTimes(2)
    expect(submitted).not.toHaveBeenCalled()
    expect(fieldInput(view, 'name').value).toBe('Ada')
    expect(view.exposed().postWriteError).toMatchObject({ postWrite: true })
    expect(actionScopes.at(-1)?.postWriteError).toMatchObject({ postWrite: true })
    expect(view.find('[role="alert"]')?.textContent).toContain('Check the record before starting another save.')
    expect(view.text()).not.toContain('Changes saved. The data could not be refreshed.')
  })

  it('handles confirmed write-refresh failure, canceled recovery, and deduplicated retry recovery', async () => {
    type RecordRow = { id: string; name: string }
    let readCalls = 0
    let pendingRead = deferred<{ data: RecordRow[] }>()
    let mode: 'fail' | 'pending' = 'fail'
    const read = vi.fn(() => (++readCalls === 1
      ? Promise.resolve({ data: [{ id: '1', name: 'Current' }] })
      : mode === 'pending' ? pendingRead.promise : Promise.reject(new Error('Refresh failed.'))))
    const serverWrite = deferred<RecordRow>()
    const submit = vi.fn((_input: { name: string }) => serverWrite.promise)
    const definition = defineResource({
      key: 'confirmed-form-recovery',
      identity: (r: RecordRow) => r.id,
      list: { permission: null, schema: z.object({ id: z.string(), name: z.string() }), columns: { name: {} }, load: read },
      create: { permission: null, ...nameForm, initialData: { name: 'Grace' }, submit },
    })
    const toastWarning = vi.spyOn(toast, 'warning').mockImplementation(() => '')
    const submitted: Array<[unknown, unknown?]> = []
    let queryClient: ReturnType<typeof useFrameworkQueryClient> | undefined
    const view = mount(defineComponent({
      setup(_, { expose }) {
        const resource = useResource(definition)
        const form = ref<Record<string, unknown> | null>(null)
        queryClient = useFrameworkQueryClient()
        expose({ form })
        return () => h('div', [
          h(ListView as Component, { resource: definition }),
          h(Form, { ...nameForm, initialData: { name: 'Grace' }, ref: form, submit: (o: { name: string }) => resource.save('create', () => submit(o)), onSubmitted: ({ result, refreshError }: { result: unknown; refreshError?: unknown }) => submitted.push([result, refreshError]) }),
        ])
      },
    }))
    await vi.waitFor(() => expect(read).toHaveBeenCalledOnce())

    const write = callExposed(view, 'submit')
    await vi.waitFor(() => expect(submit).toHaveBeenCalledOnce())
    setText(view, 'name', 'Newer draft')
    serverWrite.resolve({ id: '2', name: 'Grace' })
    await write
    await vi.waitFor(() => expect(submitted).toHaveLength(1))
    expect(submitted[0]).toEqual([{ id: '2', name: 'Grace' }, expect.objectContaining({ writeOutcome: 'confirmed' })])
    expect(view.text()).toContain('Changes saved. The data could not be refreshed.')
    expect(fieldInput(view, 'name').value).toBe('Newer draft')
    expect(toastWarning).toHaveBeenCalledOnce()

    mode = 'pending'
    const canceled = callExposed(view, 'refresh')
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(3))
    const activeQuery = queryClient!.getQueryCache().findAll({ queryKey: ['resource', 'confirmed-form-recovery', 'list'] })[0]!
    await queryClient!.cancelQueries({ queryKey: activeQuery.queryKey, exact: true })
    pendingRead.resolve({ data: [{ id: '1', name: 'Canceled read' }] })
    await canceled
    expect(exposedForm(view).postWriteError).toMatchObject({ writeOutcome: 'confirmed' })

    pendingRead = deferred<{ data: RecordRow[] }>()
    const first = callExposed(view, 'refresh')
    expect(callExposed(view, 'refresh')).toBe(first)
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(4))
    pendingRead.resolve({ data: [{ id: '1', name: 'Refreshed' }] })
    await first
    expect(exposedForm(view).postWriteError).toBeUndefined()
    expect(submit).toHaveBeenCalledOnce()
  })

  it('clears post-write blocks on target rebind and ignores late rejections, stale loads, and stale validation', async () => {
    const oldWrite = deferred<unknown>()
    const resource = ref('users')
    const id = ref('first')
    let calls = 0
    const submit = vi.fn(() => (++calls === 1 ? Promise.reject(Object.assign(new Error('May have saved.'), { postWrite: true })) : calls === 2 ? oldWrite.promise : Promise.resolve('saved')))
    const submitted = vi.fn()
    const view = mount(defineComponent({
      setup(_, { expose }) {
        const form = ref<Record<string, unknown> | null>(null)
        expose({ form })
        return () => h(Form, { ...nameForm, ref: form, resource: resource.value, id: id.value, submit, onSubmitted: submitted })
      },
    }))
    await flush()
    await callExposed(view, 'submit')
    expect(exposedForm(view).postWriteError).toMatchObject({ postWrite: true })
    resource.value = 'members'
    await flush(12)
    expect(exposedForm(view).postWriteError).toBeUndefined()

    const pendingAttempt = Promise.resolve(callExposed(view, 'submit'))
    await flush()
    id.value = 'second'
    await flush(12)
    await callExposed(view, 'submit')
    oldWrite.reject(Object.assign(new Error('Stale post-write.'), { postWrite: true }))
    await pendingAttempt
    await flush()
    expect(submitted).toHaveBeenCalledExactlyOnceWith({ result: 'saved', values: { name: 'Ada' } })
    expect(exposedForm(view).postWriteError).toBeUndefined()

    const first = deferred<{ name: string }>()
    const second = deferred<{ name: string }>()
    const loadId = ref<'first' | 'second'>('first')
    const idView = mount(defineComponent({ setup: () => () => h(Form, { schema: nameSchema, fields: nameForm.fields, id: loadId.value, load: ({ id: k }: { id?: string }) => k === 'first' ? first.promise : second.promise, submit: async () => 'saved' }) }))
    await flush()
    loadId.value = 'second'
    await flush()
    first.resolve({ name: 'stale' })
    await flush()
    expect(idView.find('[role="progressbar"]')?.getAttribute('aria-label')).toBe('Loading…')
    second.resolve({ name: 'current' })
    await flush(12)
    expect(fieldInput(idView, 'name').value).toBe('current')

    const validation = deferred<void>()
    const ageSchema = z.object({ age: z.string() })
    const currentSchema = shallowRef<z.ZodTypeAny>(nameSchema)
    const schemaView = mount(defineComponent({
      setup: () => () => h(Form, {
        schema: currentSchema.value, fields: currentSchema.value === nameSchema ? nameForm.fields : { age: { renderer: 'text' } },
        initialData: currentSchema.value === nameSchema ? { name: 'before' } : { age: 'after' },
        validators: [{ validate: async () => { await validation.promise; return { path: ['name'], message: 'Stale validation' } } }],
        submit: async () => 'saved',
      }),
    }))
    await flush()
    schemaView.find<HTMLFormElement>('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flush()
    currentSchema.value = ageSchema
    await flush()
    expect(fieldInput(schemaView, 'age').value).toBe('after')
    validation.resolve()
    await flush()
    expect(schemaView.text()).not.toContain('Stale validation')
  })
})
