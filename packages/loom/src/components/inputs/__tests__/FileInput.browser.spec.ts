import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createApp, defineComponent, h, nextTick, ref, type App } from 'vue'
import { z } from 'zod'
import type { FormFields } from '../../../forms/contracts'
import Form from '../../core/Form.vue'
import { FrameworkPlugin } from '../../../adapters/plugin'
import { createFrameworkQueryClient } from '../../../query/client'
import type { AssetAdapter, AssetValue } from '../../../assets/contracts'

type Asset = {
  kind: 'file'
  id: string
  url: string
  name: string
}

const schema = z.object({ file: z.custom<Asset | null>() })
type Input = z.input<typeof schema>
const fields = { file: { label: 'File', renderer: 'file' } } satisfies FormFields<Input>

function asset(name: string): Asset {
  return {
    kind: 'file',
    id: `/uploads/${name}`,
    url: `https://files.test/${name}`,
    name,
  }
}

function assetsFor(upload: AssetAdapter['upload']): AssetAdapter {
  return {
    read(value) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return null
      const candidate = value as Record<string, unknown>
      if (candidate.kind !== 'file' || typeof candidate.id !== 'string' || typeof candidate.url !== 'string' || typeof candidate.name !== 'string') return null
      return value as AssetValue
    },
    preview(value) {
      return { imageURL: value.url, thumbnailURL: value.url }
    },
    upload,
  }
}

const apps: App[] = []

async function settle() {
  await Promise.resolve()
  await nextTick()
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  await nextTick()
}

function selectFile(input: HTMLInputElement, file: File) {
  const transfer = new DataTransfer()
  transfer.items.add(file)
  Object.defineProperty(input, 'files', { configurable: true, value: transfer.files })
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

afterEach(() => {
  apps.splice(0).forEach((app) => app.unmount())
  document.body.innerHTML = ''
})

describe('FileInput browser behavior', () => {
  it('blocks button and Enter submission during a deferred upload, then submits once', async () => {
    let resolveUpload!: (value: Asset) => void
    const upload = () => new Promise<Asset>((resolve) => { resolveUpload = resolve })
    const submit = vi.fn(async () => undefined)
    const stored = asset('stored.pdf')
    const uploadFormSchema = schema.extend({ notes: z.string() })
    const notesValue = 'Retain the signed copy'
    const model = ref<z.input<typeof uploadFormSchema>>({ file: null, notes: notesValue })
    const host = document.createElement('div')
    document.body.append(host)
    const Root = defineComponent({
      setup: () => () => h(Form, {
        schema: uploadFormSchema,
        fields: { ...fields, notes: { renderer: 'text', label: 'Notes' } },
        modelValue: model.value,
        'onUpdate:modelValue': (value: z.input<typeof uploadFormSchema>) => { model.value = value },
        submit,
      }),
    })
    const app = createApp(Root)
    app.use(FrameworkPlugin, { adapters: { assets: assetsFor(upload) }, queryClient: createFrameworkQueryClient({ retry: 0, staleTime: 0 }) })
    app.mount(host)
    apps.push(app)
    await settle()

    selectFile(host.querySelector<HTMLInputElement>('input[type="file"]')!, new File(['first'], 'first.pdf', { type: 'application/pdf' }))
    await settle()

    const form = host.querySelector('form')!
    const button = host.querySelector<HTMLButtonElement>('button[type="submit"]')!
    const notes = host.querySelector<HTMLInputElement>('input[type="text"]')!
    expect(button.disabled).toBe(true)

    button.click()
    await userEvent.click(notes)
    await userEvent.keyboard('{Enter}')
    form.requestSubmit()
    await settle()
    expect(submit).not.toHaveBeenCalled()

    resolveUpload(stored)
    await settle()
    expect(button.disabled).toBe(false)
    expect(model.value.file).toEqual(stored)
    expect(host.textContent).toContain(stored.name)
    expect(submit).not.toHaveBeenCalled()

    await userEvent.keyboard('{Enter}')
    await settle()
    expect(submit).toHaveBeenCalledTimes(1)
    expect(submit.mock.calls[0]?.[0]).toEqual({ file: stored, notes: notesValue })
  })
})
