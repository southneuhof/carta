import { defineComponent, h, ref, type Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { FormFields } from '../../../forms/contracts'
import type { DialogFormCloseContext, DialogFormCloseReason } from '../../../forms/props'
import { defineForm } from '../../../forms/defineForm'
import ListView from '../../views/ListView.vue'
import { useResource } from '../../../resources/useResource'
import { defineResource } from '../../../resources/defineResource'
import DialogForm from '../DialogForm.vue'
import { toast } from 'vue-sonner'
import { deferred, flush, mountCore } from '../../core/__tests__/harness'

const schema = z.object({ name: z.string() })
type Input = z.input<typeof schema>
const fields = { name: { renderer: 'text' } } satisfies FormFields<Input>

interface DialogSlotScope {
  setOpen?: (value: boolean) => void
  requestClose?: (reason: DialogFormCloseReason) => Promise<boolean>
  value?: unknown
  touched?: boolean
  field?: unknown
  setValue?: (value: unknown) => void
  dirty?: boolean
  submit?: () => Promise<void>
  reset?: () => void
  [key: string]: unknown
}

interface DialogMountOptions {
  definition?: object
  props?: Record<string, unknown>
  slots?: Record<string, (scope: DialogSlotScope) => unknown>
  initialOpen?: boolean
}

interface DialogEvents {
  submitted: unknown[]
  errors: unknown[]
  openUpdates: boolean[]
}

function mountDialogForm(options: DialogMountOptions = {}) {
  const initialOpen = options.initialOpen ?? options.props?.open === true
  const open = ref(initialOpen)
  const dialogForm = ref<Record<string, unknown> | null>(null)
  const events: DialogEvents = {
    submitted: [],
    errors: [],
    openUpdates: [],
  }
  const Host = defineComponent({
    setup(_, { expose }) {
      expose({ open, dialogForm })
      return () => {
        const props: Record<string, unknown> = {
          ref: dialogForm,
          schema,
          fields,
          submit: async () => 'saved',
          ...options.definition,
          ...options.props,
          onSubmitted: ({ result }: { result: unknown }) => events.submitted.push(result),
          onError: (error: unknown) => events.errors.push(error),
        }
        props.open = open.value
        props['onUpdate:open'] = (value: boolean) => {
          events.openUpdates.push(value)
          open.value = value
        }
        return h(DialogForm, props, options.slots)
      }
    },
  })
  const view = mountCore(Host, {})
  return { view, events, setParentOpen: (value: boolean) => { open.value = value } }
}

function dialog(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('[role="dialog"]')
}

function input(): HTMLInputElement {
  const element = document.querySelector<HTMLInputElement>('[role="dialog"] input')
  if (!element) throw new Error('DialogForm did not render its input.')
  return element
}

function enterName(value: string): void {
  const element = input()
  element.value = value
  element.dispatchEvent(new Event('input', { bubbles: true }))
}

function button(label: string, container: ParentNode = document): HTMLButtonElement | undefined {
  return [...container.querySelectorAll<HTMLButtonElement>('button')].find((entry) =>
    entry.textContent?.trim() === label || entry.getAttribute('aria-label') === label,
  )
}

const mounted: Array<ReturnType<typeof mountCore>> = []

function mount(options: DialogMountOptions = {}) {
  const result = mountDialogForm(options)
  mounted.push(result.view)
  return result
}

function mountHost(component: Parameters<typeof mountCore>[0]) {
  const view = mountCore(component, {})
  mounted.push(view)
  return view
}

afterEach(() => {
  for (const view of mounted.splice(0)) view.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('DialogForm', () => {
  it('forwards a confirmed write result and refresh error once before closing', async () => {
    type RecordRow = { id: string; name: string }
    const rowSchema = z.object({ id: z.string(), name: z.string() })
    const draftSchema = z.object({ name: z.string() })
    let reads = 0
    const load = vi.fn(async () => {
      reads += 1
      if (reads > 1) throw new Error('The collection could not be refreshed.')
      return { data: [{ id: 'one', name: 'Current' }] }
    })
    const result = { id: 'two', name: 'Saved' }
    const submit = vi.fn(async () => result)
    const definition = defineResource({
      key: 'dialog-confirmed-completion',
      identity: (record: RecordRow) => record.id,
      list: { permission: null, schema: rowSchema, columns: { name: {} }, load },
      create: {
        permission: null,
        schema: draftSchema,
        fields: { name: { renderer: 'text' } },
        initialData: { name: 'Saved' },
        submit,
      },
    })
    const submitted: Array<[unknown, unknown?]> = []
    const errors: unknown[] = []
    const openUpdates: boolean[] = []
    const open = ref(true)
    const toastWarning = vi.spyOn(toast, 'warning').mockImplementation(() => '')
    const Host = defineComponent({
      setup(_, { expose }) {
        const resource = useResource(definition)
        const dialogRef = ref<Record<string, unknown> | null>(null)
        expose({ submit: () => {
          const method = dialogRef.value?.submit
          if (typeof method !== 'function') throw new Error('DialogForm did not expose submit().')
          return method()
        } })
        return () => h('div', [
          h(ListView as Component, { resource: definition }),
          h(DialogForm as Component, {
            schema: draftSchema, fields: { name: { renderer: 'text' } }, initialData: { name: 'Saved' }, submit: () => resource.save('create', submit),
            ref: dialogRef,
            open: open.value,
            'onUpdate:open': (value: boolean) => { openUpdates.push(value); open.value = value },
            onSubmitted: ({ result, refreshError }: { result: unknown; refreshError?: unknown }) => submitted.push([result, refreshError]),
            onError: (error: unknown) => errors.push(error),
          }),
        ])
      },
    })
    const view = mountHost(Host)

    await vi.waitFor(() => expect(load).toHaveBeenCalledOnce())
    const submitDialog = view.exposed().submit
    if (typeof submitDialog !== 'function') throw new Error('The DialogForm submit method was not exposed.')
    await submitDialog()
    await vi.waitFor(() => expect(submitted).toHaveLength(1))

    expect(submit).toHaveBeenCalledOnce()
    expect(submitted[0]?.[0]).toBe(result)
    expect(submitted[0]?.[1]).toMatchObject({ writeOutcome: 'confirmed', result })
    expect(errors).toEqual([])
    expect(openUpdates).toEqual([false])
    expect(open.value).toBe(false)
    expect(document.querySelector('[role="dialog"][data-open]')).toBeNull()
    expect(toastWarning).toHaveBeenCalledOnce()
  })

  it('uses the submit override and closes after success', async () => {
    const originalSubmit = vi.fn(async () => 'original')
    const effectiveSubmit = vi.fn(async () => 'effective')
    const definition = defineForm({ schema, fields, submit: originalSubmit })
    const view = mount({
      definition,
      initialOpen: true,
      props: { submit: effectiveSubmit, initialData: { name: 'Ada' } },
    })
    await flush()

    button('Submit')?.click()
    await flush()

    expect(originalSubmit).not.toHaveBeenCalled()
    expect(effectiveSubmit).toHaveBeenCalledOnce()
    expect(effectiveSubmit).toHaveBeenCalledWith({ name: 'Ada' }, expect.objectContaining({ context: {} }))
    expect(view.events.submitted).toEqual(['effective'])
    expect(view.view.exposed().open).toBe(false)
    expect(view.events.openUpdates).toEqual([false])
    expect(document.querySelector('[role="dialog"][data-open]')).toBeNull()
  })

  it('guards duplicate close requests while a dirty draft awaits approval', async () => {
    const decision = deferred<boolean>()
    const contexts: DialogFormCloseContext[] = []
    const beforeClose = vi.fn((context: DialogFormCloseContext) => {
      contexts.push(context)
      return decision.promise
    })
    const view = mount({
      initialOpen: true,
      props: { beforeClose },
    })
    await flush()
    enterName('Ada')

    button('Cancel')?.click()
    await flush()
    expect(contexts).toEqual([{ reason: 'cancel', dirty: true, submitting: false, validating: false }])
    expect(button('Cancel')?.disabled).toBe(true)
    button('Close')?.click()
    await flush()
    expect(beforeClose).toHaveBeenCalledOnce()

    decision.resolve(true)
    await flush()
    expect(view.events.openUpdates).toEqual([false])
    expect(document.querySelector('[role="dialog"][data-open]')).toBeNull()
  })

  it('ignores deferred close approval after reopen and while submitting', async () => {
    const closeDecisions = [deferred<boolean>(), deferred<boolean>()]
    let closeIndex = 0
    const submitDecision = deferred<string>()
    const submit = vi.fn(() => submitDecision.promise)
    const view = mount({
      initialOpen: true,
      props: {
        submit,
        beforeClose: () => closeDecisions[closeIndex++]!.promise,
        initialData: { name: 'Ada' },
      },
    })
    await flush()

    button('Cancel')?.click()
    await flush()
    expect(closeIndex).toBe(1)
    view.setParentOpen(false)
    await flush()
    view.setParentOpen(true)
    await flush()
    closeDecisions[0]!.resolve(true)
    await flush()

    expect(document.querySelector('[role="dialog"][data-open]')).not.toBeNull()
    expect(view.events.openUpdates).toEqual([])

    button('Cancel')?.click()
    await flush()
    expect(closeIndex).toBe(2)
    const dialogForm: unknown = view.view.exposed().dialogForm
    if (typeof dialogForm !== 'object' || dialogForm === null || !('submit' in dialogForm)) {
      throw new Error('DialogForm does not expose submit().')
    }
    const submitForm = dialogForm.submit
    if (typeof submitForm !== 'function') throw new Error('DialogForm does not expose submit().')
    const submitting = submitForm()
    await vi.waitFor(() => expect(submit).toHaveBeenCalledOnce())
    closeDecisions[1]!.resolve(true)
    await flush()

    expect(document.querySelector('[role="dialog"][data-open]')).not.toBeNull()
    expect(view.events.openUpdates).toEqual([])

    submitDecision.resolve('saved')
    await submitting
    await flush()

    expect(view.events.submitted).toEqual(['saved'])
    expect(view.events.openUpdates).toEqual([false])
    expect(document.querySelector('[role="dialog"][data-open]')).toBeNull()
  })

  it('keeps the dialog open when a close guard returns false', async () => {
    const contexts: DialogFormCloseContext[] = []
    const beforeClose = vi.fn(async (context: DialogFormCloseContext) => {
      contexts.push(context)
      return false
    })
    const view = mount({ initialOpen: true, props: { beforeClose } })
    await flush()

    button('Close')?.click()
    await flush()

    expect(contexts).toEqual([{ reason: 'dismiss', dirty: false, submitting: false, validating: false }])
    expect(document.querySelector('[role="dialog"][data-open]')).not.toBeNull()
    expect(view.events.openUpdates).toEqual([])
    expect(view.events.errors).toEqual([])
  })

  it('reports a rejected close guard and accepts a later close request', async () => {
    const beforeClose = vi.fn<() => Promise<boolean>>()
      .mockRejectedValueOnce(new Error('Close check failed.'))
      .mockResolvedValueOnce(true)
    const view = mount({ initialOpen: true, props: { beforeClose } })
    await flush()

    button('Close')?.click()
    await flush()
    expect(view.events.errors).toEqual([expect.objectContaining({ message: 'Close check failed.' })])
    expect(view.events.openUpdates).toEqual([])

    button('Close')?.click()
    await flush()
    expect(view.events.openUpdates).toEqual([false])
  })

  it('passes requestClose to a custom action slot and keeps the Form slot scope', async () => {
    const inputScopes: DialogSlotScope[] = []
    const view = mount({
      initialOpen: true,
      slots: {
        'input:name': (scope) => {
          inputScopes.push(scope)
          return h('span', { 'data-input-slot': '' }, String(scope.value ?? ''))
        },
        actions: (scope) => {
          return h('button', {
            type: 'button',
            onClick: () => { void scope.requestClose?.('cancel') },
          }, 'Custom cancel')
        },
      },
    })
    await flush()

    expect(inputScopes[0]?.field).toMatchObject({ key: 'name' })
    button('Custom cancel')?.click()
    await flush()
    expect(view.events.openUpdates).toEqual([false])
    expect(document.querySelector('[role="dialog"][data-open]')).toBeNull()
  })

  it('starts closed and creates fresh defaults and a new load for each opening', async () => {
    const show = ref(false)
    let defaultCalls = 0
    let loadCalls = 0
    const load = vi.fn(async () => ({ name: `loaded-${++loadCalls}` }))
    const Host = defineComponent({
      setup: () => () => h('div', [
        h('button', { type: 'button', onClick: () => { show.value = true } }, 'Open parent'),
        h('button', { type: 'button', onClick: () => { show.value = false } }, 'Close parent'),
        h(DialogForm, {
          schema,
          fields: { name: { renderer: 'text', initialValue: () => `default-${++defaultCalls}` } },
          load,
          submit: async () => 'saved',
          open: show.value,
          'onUpdate:open': (value: boolean) => { show.value = value },
          title: 'Edit record',
        }),
      ]),
    })
    const view = mountHost(Host)

    expect(dialog()).toBeNull()
    button('Open parent', view.host)?.click()
    await flush(12)
    expect(dialog()).not.toBeNull()
    expect(load).toHaveBeenCalledTimes(1)
    expect(input().value).toBe('loaded-1')
    enterName('edited')

    button('Close parent', view.host)?.click()
    await flush()
    expect(dialog()).toBeNull()
    button('Open parent', view.host)?.click()
    await flush(12)

    expect(dialog()).not.toBeNull()
    expect(load).toHaveBeenCalledTimes(2)
    expect(input().value).toBe('loaded-2')
    expect(defaultCalls).toBe(2)
  })

  it('restores the parent supplied draft after the editing Form unmounts', async () => {
    const show = ref(false)
    const draft = ref<Partial<Input>>({ name: 'Parent value' })
    const updateDraft = vi.fn((value: Partial<Input>) => { draft.value = value })
    const Host = defineComponent({
      setup: () => () => h('div', [
        h('button', { type: 'button', onClick: () => { show.value = true } }, 'Open parent'),
        h('button', { type: 'button', onClick: () => { show.value = false } }, 'Close parent'),
        h(DialogForm, {
          schema,
          fields,
          modelValue: draft.value,
          open: show.value,
          'onUpdate:modelValue': (value: Partial<Input>) => updateDraft(value),
          'onUpdate:open': (value: boolean) => { show.value = value },
        }),
      ]),
    })
    const view = mountHost(Host)

    button('Open parent', view.host)?.click()
    await flush()
    expect(input().value).toBe('Parent value')
    enterName('Changed by parent model')
    await flush()
    expect(updateDraft).toHaveBeenCalledOnce()
    expect(draft.value).toEqual({ name: 'Changed by parent model' })

    button('Close parent', view.host)?.click()
    await flush()
    button('Open parent', view.host)?.click()
    await flush()

    expect(input().value).toBe('Changed by parent model')
  })

  it('keeps a late save from changing a reopened dialog session', async () => {
    const first = deferred<string>()
    const second = deferred<string>()
    const show = ref(false)
    const submitted: string[] = []
    let submitCalls = 0
    const submit = vi.fn(() => submitCalls++ === 0 ? first.promise : second.promise)
    const Host = defineComponent({
      setup: () => () => h('div', [
        h('button', { type: 'button', onClick: () => { show.value = true } }, 'Open parent'),
        h('button', { type: 'button', onClick: () => { show.value = false } }, 'Close parent'),
        h(DialogForm, {
          schema,
          fields,
          initialData: { name: 'Ada' },
          submit,
          submitLabel: 'Save',
          closeOnSubmitted: false,
          open: show.value,
          'onUpdate:open': (value: boolean) => { show.value = value },
          onSubmitted: ({ result }: { result: string }) => submitted.push(result),
        }),
      ]),
    })
    const view = mountHost(Host)

    button('Open parent', view.host)?.click()
    await flush()
    button('Save', dialog()!)?.click()
    await flush()
    expect(submit).toHaveBeenCalledOnce()

    button('Close parent', view.host)?.click()
    await flush()
    expect(dialog()).toBeNull()

    button('Open parent', view.host)?.click()
    await flush()
    button('Save', dialog()!)?.click()
    await flush()
    expect(submit).toHaveBeenCalledTimes(2)

    first.resolve('old result')
    await flush()

    expect(submitted).toEqual([])
    expect(dialog()).not.toBeNull()
    expect(button('Save', dialog()!)?.disabled).toBe(true)

    second.resolve('current result')
    await flush()

    expect(submitted).toEqual(['current result'])
    expect(dialog()).not.toBeNull()
  })
})
