import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, defineComponent, h, nextTick, ref, type App, type VNodeChild } from 'vue'
import { z } from 'zod/v4'
import { FrameworkPlugin } from '../../../adapters/plugin'
import { createFrameworkQueryClient } from '../../../query/client'
import { defineForm } from '../../../forms/defineForm'
import Form from '../Form.vue'

const apps: App[] = []

async function settle() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

function mountFormBrowser(render: () => VNodeChild) {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp(defineComponent({ setup: () => render }))
  app.use(FrameworkPlugin, { queryClient: createFrameworkQueryClient({ retry: 0, staleTime: 0 }) })
  app.mount(host)
  apps.push(app)
  return host
}

afterEach(() => {
  apps.splice(0).forEach((app) => app.unmount())
  document.body.innerHTML = ''
})

describe('Form control contracts in the browser', () => {
  it('labels an M3 switch once and links its supporting message through defineForm', async () => {
    const modelValue = ref({ active: false })
    const form = defineForm({
      schema: z.object({ active: z.boolean() }),
      fields: {
        active: {
          renderer: 'switch',
          label: 'Active account',
          props: { description: 'Allow sign in', helperMessage: 'This takes effect immediately.' },
        },
      },
    })
    const host = mountFormBrowser(() => h(Form, {
      ...form,
      modelValue: modelValue.value,
      'onUpdate:modelValue': (value) => { modelValue.value = value },
    }))
    await vi.waitFor(() => expect(host.querySelector('[role="switch"]')).not.toBeNull())

    const control = host.querySelector<HTMLButtonElement>('[role="switch"]')!
    const labels = host.querySelectorAll<HTMLLabelElement>(`label[for="${control.id}"]`)
    expect(labels).toHaveLength(1)
    expect(labels[0]?.control).toBe(control)
    expect(labels[0]?.textContent).toContain('Active account')
    expect(host.textContent).toContain('Allow sign in')

    const descriptionId = control.getAttribute('aria-describedby')
    expect(descriptionId?.trim().split(/\s+/)).toHaveLength(1)
    expect(document.getElementById(descriptionId ?? '')?.textContent).toBe('This takes effect immediately.')

    await userEvent.click(labels[0]!)
    expect(control.getAttribute('aria-checked')).toBe('true')
    expect(modelValue.value.active).toBe(true)
  })

  it('blocks Save when the real DateInput retains invalid pasted text', async () => {
    const modelValue = ref<{ date?: string }>({ date: '2026-02-15' })
    const submitResult = vi.fn(async (data: { date?: string }) => data)
    const host = mountFormBrowser(() => h(Form, {
      schema: z.object({ date: z.string().optional() }),
      fields: { date: { renderer: 'date', props: { teleport: false } } },
      modelValue: modelValue.value,
      'onUpdate:modelValue': (value) => { modelValue.value = value },
      submit: submitResult,
    }))
    const field = 'input[id$="-field-date"]'
    await vi.waitFor(() => expect(host.querySelector(field)).not.toBeNull())

    const input = host.querySelector<HTMLInputElement>(field)
    if (!input) throw new Error('DateInput did not render its real text input.')
    input.focus()
    const clipboard = new DataTransfer()
    clipboard.setData('text/plain', 'not-a-date')
    input.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, clipboardData: clipboard }))
    input.value = 'not-a-date'
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: 'not-a-date' }))
    await vi.waitFor(() => expect(input.value).toBe('not-a-date'))
    expect(modelValue.value.date).toBe('2026-02-15')

    const save = host.querySelector<HTMLButtonElement>('form button[type="submit"]')
    if (!save) throw new Error('The Save action did not render.')
    save.click()
    await settle()

    expect(submitResult).not.toHaveBeenCalled()
    expect(host.textContent).toContain('Enter a valid date.')

    input.value = '2026-02-20'
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '2026-02-20' }))
    await vi.waitFor(() => expect(modelValue.value.date).toBe('2026-02-20'))
    save.click()
    await vi.waitFor(() => expect(submitResult).toHaveBeenCalledOnce())

    expect(submitResult.mock.calls[0]?.[0]).toEqual({ date: '2026-02-20' })
  })

  it('blocks Enter after a post-write failure and keeps the warning visible', async () => {
    const submit = vi.fn(async () => {
      throw Object.assign(new Error('The write may have completed.'), { postWrite: true })
    })
    const host = mountFormBrowser(() => h(Form, {
      schema: z.object({ name: z.string() }),
      fields: { name: { renderer: 'text' } },
      initialData: { name: 'Ada' },
      submit,
    }))
    await settle()

    const name = host.querySelector<HTMLInputElement>('input[id$="-field-name"]')
    const save = host.querySelector<HTMLButtonElement>('button[type="submit"]')
    if (!name || !save) throw new Error('The Form controls did not render.')
    await userEvent.click(save)
    await vi.waitFor(() => expect(submit).toHaveBeenCalledOnce())
    expect(save.disabled).toBe(true)
    expect(host.textContent).toContain('Check the record before starting another save.')

    await userEvent.click(name)
    await userEvent.keyboard('{Enter}')
    await settle()

    expect(submit).toHaveBeenCalledOnce()
    expect(host.textContent).toContain('Check the record before starting another save.')
  })
})
