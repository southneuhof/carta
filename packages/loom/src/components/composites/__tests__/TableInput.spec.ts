import { defineComponent, h, ref } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { z } from 'zod/v4'
import TableInput from '../form-inputs/TableInput.vue'
import { flush, mountCore } from '../../core/__tests__/harness'
import type { FormFieldContext } from '../../../forms/contracts'
import type { TableColumnContext } from '../../../tables/contracts'
import { defineForm } from '../../../forms/defineForm'
import { defineTable } from '../../../tables/defineTable'

type Row = { id: string; name: string }

const first: Row = { id: 'one', name: 'First' }
const second: Row = { id: 'two', name: 'Second' }
const rowSchema = z.object({ id: z.string(), name: z.string() })
const inputSchema = z.object({ id: z.string().default('generated'), label: z.string() }).transform(({ id, label }) => ({ id, name: label }))
const table = defineTable({ schema: rowSchema, columns: { name: {} } })
const form = defineForm({ schema: inputSchema, fields: { label: { renderer: 'text', initialValue: () => 'Draft row' } } })
const toDraft = (row: Row) => ({ id: row.id, label: row.name })

const mounted: Array<ReturnType<typeof mountCore>> = []

function mount(component: Parameters<typeof mountCore>[0], props: Record<string, unknown>, options?: Parameters<typeof mountCore>[2]) {
  const view = mountCore(component, props, options)
  mounted.push(view)
  return view
}

afterEach(() => {
  for (const view of mounted.splice(0)) view.unmount()
  document.body.innerHTML = ''
})

describe('TableInput surface', () => {
  it('renders rows and mutation controls through core components', () => {
    const view = mount(TableInput, { table, form, toDraft, modelValue: [first, second] })

    expect(view.text()).toContain('First')
    expect(view.text()).toContain('Second')
    expect(view.text()).toContain('Add')
    const addButton = view.all<HTMLButtonElement>('button').find((button) => button.textContent?.includes('Add'))
    expect(addButton?.hasAttribute('aria-labelledby')).toBe(false)
    expect(view.all('[aria-label="Edit row"]')).toHaveLength(2)
    expect(view.all('[aria-label="Delete row"]')).toHaveLength(2)
    expect(view.all('[aria-label="Row actions"]')).toHaveLength(2)

    const labeled = mount(TableInput, { id: 'checklist-field', table, form, toDraft, addLabel: 'Add checklist item', modelValue: [] })
    const customAdd = labeled.all<HTMLButtonElement>('button').find((button) => button.textContent?.includes('Add checklist item'))
    expect(customAdd).not.toBeUndefined()
    expect(customAdd?.id).not.toBe('checklist-field')
    expect(labeled.find('[role="group"]')?.id).toBe('checklist-field')
  })

  it('uses the row form input factory for a new row', async () => {
    const view = mount(TableInput, { table, form, toDraft, modelValue: [] })
    const createButton = view.all('button').find((button) => button.textContent?.includes('Add'))

    createButton?.click()
    await flush()

    expect(document.body.querySelector<HTMLInputElement>('[role="dialog"] input')?.value).toBe('Draft row')
  })

  it('adds a row when the initial model is undefined', async () => {
    let emittedRows: unknown
    const view = mount(TableInput, {
      table,
      form,
      toDraft,
      modelValue: undefined,
      'onUpdate:modelValue': (rows: unknown) => { emittedRows = rows },
    })

    view.all('button').find((button) => button.textContent?.includes('Add'))?.click()
    await flush()
    document.body.querySelector<HTMLButtonElement>('[role="dialog"] button[type="submit"]')?.click()
    await flush(10)

    expect(emittedRows).toEqual([{ id: 'generated', name: 'Draft row' }])
  })

  it('keeps row edit sessions separate, commits parsed output immutably, and closes the dialog when disabled', async () => {
    const rows = ref<Row[]>([first, second])
    const disabled = ref(false)
    const Host = defineComponent({
      setup: () => () => h(TableInput, {
        table,
        form,
        toDraft,
        modelValue: rows.value,
        disabled: disabled.value,
        'onUpdate:modelValue': (value: Row[]) => { rows.value = value },
      }),
    })
    const view = mount(Host, {})
    await flush()

    view.all<HTMLButtonElement>('[aria-label="Edit row"]')[0]?.click()
    await flush()

    const firstInput = document.body.querySelector<HTMLInputElement>('[role="dialog"] input')
    expect(firstInput?.value).toBe('First')
    if (!firstInput) throw new Error('Edit form input was not mounted.')
    firstInput.value = 'Changed'
    firstInput.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    document.body.querySelector<HTMLButtonElement>('[role="dialog"] button[type="submit"]')?.click()
    await flush(10)

    expect(rows.value).toEqual([{ id: 'one', name: 'Changed' }, second])
    expect(rows.value[0]).not.toBe(first)
    expect(first).toEqual({ id: 'one', name: 'First' })
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()

    view.all<HTMLButtonElement>('[aria-label="Edit row"]')[1]?.click()
    await flush()
    expect(document.body.querySelector<HTMLInputElement>('[role="dialog"] input')?.value).toBe('Second')

    disabled.value = true
    await flush()
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()
    expect(view.find('[aria-label="Edit row"]')).toBeNull()
    expect(view.find('[aria-label="Delete row"]')).toBeNull()
    expect(rows.value).toEqual([{ id: 'one', name: 'Changed' }, second])
  })

  it('hides mutation controls while disabled', () => {
    const view = mount(TableInput, {
      table,
      form,
      toDraft,
      modelValue: [first],
      disabled: true,
      reorderable: true,
      rowKey: 'id',
    })

    expect(view.text()).not.toContain('Add')
    expect(view.find('[aria-label="Edit row"]')).toBeNull()
    expect(view.find('[aria-label="Delete row"]')).toBeNull()
  })

  it('keeps read-only rows free of editor and reorder controls', () => {
    const view = mount(TableInput, { table, modelValue: [first] })

    expect(view.text()).toContain('First')
    expect(view.text()).not.toContain('Add')
    expect(view.find('[aria-label="Edit row"]')).toBeNull()
    expect(view.find('[aria-label="Delete row"]')).toBeNull()
  })

  it('preserves create-button and table customization slots', () => {
    const view = mount(
      TableInput,
      { table, form, toDraft, modelValue: [first] },
      {
        slots: {
          'create-button': () => h('span', { 'data-custom-create': '' }, 'Custom create'),
          table: ({ data }) => h('div', { 'data-custom-table': '' }, `${(data as unknown[]).length} custom row`),
        },
      },
    )

    expect(view.find('[data-custom-create]')?.textContent).toBe('Custom create')
    expect(view.find('[data-custom-table]')?.textContent).toBe('1 custom row')
  })

  it('passes the table context into each row form resolver', async () => {
    type WorkspaceContext = { workspaceId: string }
    const contextualTable = defineTable({
      schema: rowSchema,
      columns: {
        name: ({ context }: TableColumnContext<WorkspaceContext>) => ({ read: (row: Row) => `${context.workspaceId}: ${row.name}` }),
      },
    })
    const workspaceForm = defineForm({
      schema: inputSchema,
      fields: {
        label: ({ context }: FormFieldContext<{ id?: string; label: string }, WorkspaceContext>) => ({
          renderer: 'text' as const,
          label: `${context.workspaceId} row`,
          props: { placeholder: context.workspaceId },
        }),
      },
    })
    const view = mount(TableInput, {
      table: contextualTable,
      form: workspaceForm,
      context: { workspaceId: 'north' },
      toDraft,
      modelValue: [first],
    })
    await flush()

    expect(view.text()).toContain('north: First')
    view.find<HTMLButtonElement>('[aria-label="Edit row"]')?.click()
    await flush()

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!
    expect(dialog.querySelector('label')?.textContent).toContain('north row')
    expect(dialog.querySelector<HTMLInputElement>('input')?.placeholder).toBe('north')
  })

  it('keeps nested table and row form contexts ahead of TableInput context', async () => {
    type WorkspaceContext = { workspaceId: string }
    const contextualTable = {
      ...defineTable({
        schema: rowSchema,
        columns: {
          name: ({ context }: TableColumnContext<WorkspaceContext>) => ({ read: (row: Row) => `${context.workspaceId}: ${row.name}` }),
        },
      }),
      context: { workspaceId: 'Table local' },
    }
    const contextualForm = defineForm({
      schema: inputSchema,
      fields: {
        label: ({ context }: FormFieldContext<{ id?: string; label: string }, WorkspaceContext>) => ({
          renderer: 'text' as const,
          label: `${context.workspaceId} row`,
          props: { placeholder: context.workspaceId },
        }),
      },
    })
    const formWithContext = { ...contextualForm, context: { workspaceId: 'Form local' } }
    const view = mount(TableInput, {
      table: contextualTable,
      form: formWithContext,
      context: { workspaceId: 'Input outer' },
      toDraft,
      modelValue: [first],
    })
    await flush()

    expect(view.text()).toContain('Table local: First')
    view.find<HTMLButtonElement>('[aria-label="Edit row"]')?.click()
    await flush()

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!
    expect(dialog.querySelector('label')?.textContent).toContain('Form local row')
    expect(dialog.querySelector<HTMLInputElement>('input')?.placeholder).toBe('Form local')
  })
})
