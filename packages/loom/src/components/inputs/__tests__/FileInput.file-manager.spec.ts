import { z } from 'zod'
import Form from '../../core/Form.vue'
import { defineForm } from '../../../forms/defineForm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, ref, type App, type Component, type VNode } from 'vue'
import type { AssetAdapter, AssetValue } from '../../../assets/contracts'
import { FrameworkPlugin } from '../../../adapters/plugin'
import { createFrameworkQueryClient } from '../../../query/client'
import FileManagerInput from '../../../file-manager/FileManagerInput.vue'
import { FileManagerPlugin, type FileManagerPluginOptions, type ManagedAsset } from '../../../file-manager'
import FileInput from '../FileInput.vue'
import ImageInput from '../ImageInput.vue'

const stored: AssetValue = {
  kind: 'file',
  id: 'uploads/report.pdf',
  url: 'https://files.test/report.pdf',
  name: 'report.pdf',
  mimeType: 'application/pdf',
}
const secondStored: AssetValue = {
  kind: 'file',
  id: 'uploads/photo.png',
  url: 'https://files.test/photo.png',
  name: 'photo.png',
  mimeType: 'image/png',
}
const thirdStored: AssetValue = {
  kind: 'file',
  id: 'uploads/avatar.png',
  url: 'https://files.test/avatar.png',
  name: 'avatar.png',
  mimeType: 'image/png',
}
const toManaged = (asset: AssetValue): ManagedAsset => ({
  kind: 'file',
  id: asset.id,
  name: asset.name,
  mimeType: asset.mimeType,
  previewUrl: asset.url,
})
const managed = toManaged(stored)
const managedAssets = [managed, toManaged(secondStored), toManaged(thirdStored)]
const apps: App[] = []

function assetAdapter(read: AssetAdapter['read']): AssetAdapter {
  return {
    read,
    preview: (asset) => ({ imageURL: asset.url, thumbnailURL: asset.url }),
    upload: async () => stored,
  }
}

function readFixture(value: unknown): AssetValue | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const id = Reflect.get(value, 'id')
  return [stored, secondStored, thirdStored].find((item) => item.id === id) ?? null
}

function fileManagerOptions(
  toModel: FileManagerPluginOptions['values']['toModel'] = async () => stored,
  fromModel: FileManagerPluginOptions['values']['fromModel'] = () => managed,
): FileManagerPluginOptions {
  return {
    root: 'uploads/',
    operations: { list: async () => ({ data: managedAssets }) },
    values: { fromModel, toModel },
  }
}

function mountFileManager(
  render: () => VNode,
  options: {
    read?: AssetAdapter['read']
    toModel?: FileManagerPluginOptions['values']['toModel']
    fromModel?: FileManagerPluginOptions['values']['fromModel']
  } = {},
) {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp(defineComponent({ setup: () => render }))
  app.use(FrameworkPlugin, {
    adapters: { assets: assetAdapter(options.read ?? readFixture) },
    queryClient: createFrameworkQueryClient({ retry: 0, staleTime: 0 }),
  })
  app.use(FileManagerPlugin, fileManagerOptions(options.toModel, options.fromModel))
  app.mount(host)
  apps.push(app)
  return host
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise })
  return { promise, resolve }
}

async function flush() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await Promise.resolve()
    await nextTick()
  }
}

function findButton(label: string) {
  return [...document.body.querySelectorAll<HTMLButtonElement>('button')]
    .find((button) => button.textContent?.includes(label))
}

function findMenuItem(label: string) {
  return [...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    .find((item) => item.textContent?.includes(label))
}

function openSourceMenu(button: HTMLButtonElement | undefined) {
  button?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
}

async function openPicker(host: HTMLElement, source: 'file-manager' | 'file' | 'image') {
  if (source === 'file-manager') {
    const trigger = findButton('Choose file')
    expect(trigger).toBeDefined()
    trigger?.click()
    return
  }
  const sourceButton = source === 'file'
    ? findButton('Choose file source')
    : host.querySelector<HTMLButtonElement>('[aria-label="Choose image source"]') ?? undefined
  expect(sourceButton).toBeDefined()
  openSourceMenu(sourceButton)
  await flush()
  const pickerItem = findMenuItem('Choose from file manager')
  expect(pickerItem).toBeDefined()
  pickerItem?.click()
}

afterEach(() => {
  apps.splice(0).forEach((app) => app.unmount())
  document.body.innerHTML = ''
})

describe('FileManager asset selection', () => {
  it('renders a direct invalid asset error through BaseInput', async () => {
    const invalid: AssetValue = { ...stored, id: 'uploads/missing.pdf' }
    const host = mountFileManager(() => h(FileManagerInput, { modelValue: invalid }))
    await flush()

    expect(host.querySelector('[role="alert"]')?.textContent).toBe('Invalid asset value.')
    expect(host.querySelector('button')?.textContent).toContain('Choose file')
  })

  it('keeps direct asset provider failures visible', async () => {
    const host = mountFileManager(() => h(FileManagerInput, { modelValue: stored }), {
      fromModel: async () => { throw new Error('Asset lookup failed.') },
    })
    await flush()

    expect(host.querySelector('[role="alert"]')?.textContent).toBe('Asset lookup failed.')
    expect(host.querySelector('button')?.textContent).toContain('Choose file')
  })

  it('commits the canonical asset after a FileInput picker selection', async () => {
    const selection = { ...stored, name: 'Picker label.pdf' }
    const model = ref<AssetValue | null>(null)
    const host = mountFileManager(
      () => h(FileInput, {
        modelValue: model.value,
        'onUpdate:modelValue': (value: AssetValue | null) => { model.value = value },
      }),
      { toModel: async () => selection },
    )
    await flush()

    await openPicker(host, 'file')
    await vi.waitFor(() => expect(findButton(stored.name), document.body.textContent).toBeDefined())
    await flush()
    findButton(stored.name)?.click()
    await flush()

    expect(model.value).toEqual(stored)
    expect(host.textContent).toContain(stored.name)
  })

  it('selects a stored asset through the standalone FileManagerInput', async () => {
    const model = ref<AssetValue | null>(null)
    const host = mountFileManager(() => h(FileManagerInput, {
      modelValue: model.value,
      'onUpdate:modelValue': (value: AssetValue | null) => { model.value = value },
    }))
    await flush()

    await openPicker(host, 'file-manager')
    await vi.waitFor(() => expect(findButton(stored.name)).toBeDefined())
    findButton(stored.name)?.click()
    await flush()

    expect(model.value).toEqual(stored)
    expect(host.textContent).toContain(stored.name)
  })

  it('keeps the FileManagerInput picker open after a conversion error', async () => {
    const update = vi.fn()
    const host = mountFileManager(
      () => h(FileManagerInput, { modelValue: null, 'onUpdate:modelValue': update }),
      { toModel: async () => { throw new Error('Could not convert the asset.') } },
    )

    await openPicker(host, 'file-manager')
    await vi.waitFor(() => expect(findButton(stored.name)).toBeDefined())
    findButton(stored.name)?.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('[role="dialog"]')).not.toBeNull()
      expect(host.querySelector('[role="alert"]')?.textContent).toBe('Could not convert the asset.')
    })
    expect(update).not.toHaveBeenCalled()
  })

  it('blocks form submission until the FileManagerInput conversion finishes', async () => {
    const conversion = deferred<AssetValue>()
    const submit = vi.fn()
    const form = defineForm({
      schema: z.object({ attachment: z.custom<AssetValue>() }),
      fields: {},
      submit,
    })
    const host = mountFileManager(
      () => h(Form, { ...form, fields: { attachment: { renderer: FileManagerInput } } }),
      { toModel: () => conversion.promise },
    )

    await openPicker(host, 'file-manager')
    await vi.waitFor(() => expect(findButton(stored.name)).toBeDefined())
    findButton(stored.name)?.click()
    await flush()
    const send = () => host.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    send()
    await flush()
    expect(submit).not.toHaveBeenCalled()
    conversion.resolve(stored)
    await vi.waitFor(() => expect(host.querySelector('form')?.textContent).toContain(stored.name))
    send()
    await vi.waitFor(() => expect(submit).toHaveBeenCalledWith({ attachment: stored }, expect.any(Object)))
  })

  it.each([
    { name: 'FileManagerInput', component: FileManagerInput as Component, source: 'file-manager' as const },
    { name: 'FileInput', component: FileInput as Component, source: 'file' as const },
  ])('does not commit a pending $name selection after disable', async ({ component, source }) => {
    const request = deferred<AssetValue>()
    const model = ref<AssetValue | null>(null)
    const disabled = ref(false)
    const host = mountFileManager(
      () => h(component, {
        modelValue: model.value,
        disabled: disabled.value,
        'onUpdate:modelValue': (value: AssetValue | null) => { model.value = value },
      }),
      {
        read: (value) => (value === stored ? stored : null),
        toModel: () => request.promise,
      },
    )
    await flush()

    await openPicker(host, source)
    await vi.waitFor(() => expect(findButton(stored.name)).toBeDefined())
    findButton(stored.name)?.click()
    await flush()

    disabled.value = true
    await flush()
    request.resolve(stored)
    await flush()

    expect(model.value).toBeNull()
  })

  it.each([
    { name: 'FileInput', component: FileInput as Component, source: 'file' as const, picked: stored, replacement: secondStored },
    { name: 'ImageInput', component: ImageInput as Component, source: 'image' as const, picked: secondStored, replacement: thirdStored },
    { name: 'FileManagerInput', component: FileManagerInput as Component, source: 'file-manager' as const, picked: stored, replacement: secondStored },
  ])('preserves an external $name model replacement while a selection is pending', async ({ component, source, picked, replacement }) => {
    const pending = new Map<string, ReturnType<typeof deferred<AssetValue>>>()
    const model = ref<AssetValue[]>([])
    const updates: Array<AssetValue | AssetValue[] | null> = []
    const host = mountFileManager(
      () => h(component, {
        multi: true,
        modelValue: model.value,
        'onUpdate:modelValue': (value: AssetValue | AssetValue[] | null) => {
          updates.push(value)
          if (Array.isArray(value)) model.value = value
        },
      }),
      {
        toModel: (asset) => {
          const request = deferred<AssetValue>()
          pending.set(asset.id, request)
          return request.promise
        },
      },
    )
    await flush()

    await openPicker(host, source)
    await vi.waitFor(() => expect(findButton(picked.name), document.body.textContent).toBeDefined())
    findButton(picked.name)?.click()
    expect([...pending.keys()]).toEqual([picked.id])

    model.value = [replacement]
    await flush()
    pending.get(picked.id)?.resolve(picked)
    await flush()

    expect(model.value).toEqual([replacement])
    expect(updates).toEqual([])
  })
})
