import { afterEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'vue-sonner'
import type { AssetAdapter, AssetValue } from '../../../assets/contracts'
import type { UploadContext } from '../../../contracts/upload'
import CameraInput from '../CameraInput.vue'
import { deferred, mountInput, testAssetAdapter } from './harness'

const stored: AssetValue = {
  kind: 'file',
  id: 'uploads/current.png',
  url: 'https://files.test/current.png',
  name: 'current.png',
  mimeType: 'image/png',
}
const replacement: AssetValue = {
  kind: 'file',
  id: 'uploads/replacement.png',
  url: 'https://files.test/replacement.png',
  name: 'replacement.png',
  mimeType: 'image/png',
}
const cleanup: Array<() => void> = []
const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')

function findButton(root: ParentNode, text: string) {
  return [...root.querySelectorAll<HTMLButtonElement>('button')].find((button) => button.textContent?.includes(text))
}

function clickDialogButton(label: string) {
  const button = document.querySelector<HTMLButtonElement>(`[role="dialog"] button[aria-label="${label}"]`)
  expect(button).not.toBeNull()
  button!.click()
}

function installCamera(getUserMedia: () => Promise<MediaStream>) {
  const request = vi.fn(getUserMedia)
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: request },
  })
  return request
}

function installCanvas(withBlob = false) {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D)
  if (withBlob) {
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback, type) => {
      callback(new Blob(['png'], { type: type ?? 'image/png' }))
    })
  }
}

function createStream() {
  const stop = vi.fn()
  const stream = {
    getTracks: () => [{ stop }],
    getVideoTracks: () => [{ getSettings: () => ({ width: 640, height: 480 }) }],
  } as unknown as MediaStream
  return { stream, stop }
}

async function startCamera() {
  const request = deferred<MediaStream>()
  const getUserMedia = installCamera(() => request.promise)
  const toastError = vi.spyOn(toast, 'error').mockImplementation(() => '')
  const mounted = mountInput<AssetValue | null>(CameraInput, { model: stored })
  cleanup.push(mounted.cleanup)

  findButton(mounted.host, 'Retake photo')?.click()
  await mounted.flush()
  expect(getUserMedia).toHaveBeenCalledOnce()

  return { mounted, request, toastError, error: new Error('Camera permission was denied.') }
}

async function startUpload() {
  const request = deferred<AssetValue>()
  const adapter: AssetAdapter = {
    ...testAssetAdapter,
    upload: vi.fn((_file: Blob, _context: UploadContext) => request.promise),
  }
  installCamera(async () => createStream().stream)
  installCanvas(true)
  const toastError = vi.spyOn(toast, 'error').mockImplementation(() => '')
  const mounted = mountInput<AssetValue | null>(CameraInput, { model: stored, adapters: { assets: adapter } })
  cleanup.push(mounted.cleanup)

  findButton(mounted.host, 'Retake photo')?.click()
  await mounted.flush()
  clickDialogButton('Take photo')
  await mounted.flush()
  clickDialogButton('Save photo')
  await vi.waitFor(() => expect(adapter.upload).toHaveBeenCalled())
  const capture = adapter.upload.mock.calls[0]?.[0]
  expect(capture).toBeInstanceOf(File)
  expect((capture as File).name).toBe('capture.png')
  expect((capture as File).type).toBe('image/png')

  return { mounted, request, toastError, error: new Error('Upload was rejected.') }
}

afterEach(() => {
  cleanup.splice(0).forEach((dispose) => dispose())
  vi.restoreAllMocks()
  if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
  else Reflect.deleteProperty(navigator, 'mediaDevices')
  document.body.innerHTML = ''
})

describe('CameraInput async ownership', () => {
  it('commits a local capture without an asset adapter and stops its camera stream', async () => {
    const current = createStream()
    installCamera(async () => current.stream)
    installCanvas(true)
    const mounted = mountInput<File | null>(CameraInput, {
      model: null,
      props: { mode: 'file' },
      framework: false,
    })
    cleanup.push(mounted.cleanup)

    findButton(mounted.host, 'Open camera')?.click()
    await mounted.flush()
    clickDialogButton('Take photo')
    await mounted.flush()
    clickDialogButton('Save photo')
    await mounted.flush()

    expect(mounted.model.value).toBeInstanceOf(File)
    expect((mounted.model.value as File).name).toBe('capture.png')
    expect((mounted.model.value as File).type).toBe('image/png')
    expect(current.stop).toHaveBeenCalledOnce()
  })

  it('stops and detaches the current stream before reacquiring on retake', async () => {
    const current = createStream()
    const next = createStream()
    const pending = deferred<MediaStream>()
    const getUserMedia = installCamera(vi.fn()
      .mockResolvedValueOnce(current.stream)
      .mockImplementationOnce(() => pending.promise))
    installCanvas()
    const mounted = mountInput(CameraInput, { model: stored })
    cleanup.push(mounted.cleanup)

    findButton(mounted.host, 'Retake photo')?.click()
    await mounted.flush()
    const video = document.querySelector<HTMLVideoElement>('[role="dialog"] video')
    expect(video?.srcObject).toBe(current.stream)

    clickDialogButton('Take photo')
    await mounted.flush()
    clickDialogButton('Retake photo')
    await mounted.flush()

    expect(getUserMedia).toHaveBeenCalledTimes(2)
    expect(current.stop).toHaveBeenCalledOnce()
    expect(video?.srcObject).toBeNull()

    pending.resolve(next.stream)
    await mounted.flush()

    expect(video?.srcObject).toBe(next.stream)
  })

  it('stops a stale stream that resolves after retake starts a newer request', async () => {
    const stale = createStream()
    const current = createStream()
    const first = deferred<MediaStream>()
    const second = deferred<MediaStream>()
    const getUserMedia = installCamera(vi.fn()
      .mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => second.promise))
    installCanvas()
    const mounted = mountInput(CameraInput, { model: stored })
    cleanup.push(mounted.cleanup)

    findButton(mounted.host, 'Retake photo')?.click()
    await mounted.flush()
    clickDialogButton('Take photo')
    await mounted.flush()
    clickDialogButton('Retake photo')
    await mounted.flush()

    expect(getUserMedia).toHaveBeenCalledTimes(2)
    first.resolve(stale.stream)
    await mounted.flush()

    const video = document.querySelector<HTMLVideoElement>('[role="dialog"] video')
    expect(stale.stop).toHaveBeenCalledOnce()
    expect(video?.srcObject).toBeFalsy()

    second.resolve(current.stream)
    await mounted.flush()

    expect(video?.srcObject).toBe(current.stream)
  })

  it('closes the camera and stops a late stream when the value mode changes', async () => {
    const stale = createStream()
    const request = deferred<MediaStream>()
    const getUserMedia = installCamera(() => request.promise)
    installCanvas()
    const mounted = mountInput<File | null>(CameraInput, {
      model: null,
      props: { mode: 'file' },
      framework: false,
    })
    cleanup.push(mounted.cleanup)

    findButton(mounted.host, 'Open camera')?.click()
    await mounted.flush()
    expect(getUserMedia).toHaveBeenCalledOnce()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()

    mounted.setProps({ mode: 'asset' })
    await mounted.flush()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    request.resolve(stale.stream)
    await mounted.flush()

    expect(stale.stop).toHaveBeenCalledOnce()
  })

  it.each(['dialog closes', 'component unmounts'] as const)('stops and clears the active stream when the %s', async (trigger) => {
    const current = createStream()
    installCamera(async () => current.stream)
    const mounted = mountInput(CameraInput, { model: stored })
    const disposeIndex = cleanup.push(mounted.cleanup) - 1

    findButton(mounted.host, 'Retake photo')?.click()
    await mounted.flush()
    const video = document.querySelector<HTMLVideoElement>('[role="dialog"] video')
    expect(video?.srcObject).toBe(current.stream)

    if (trigger === 'dialog closes') {
      clickDialogButton('Close')
      await mounted.flush()
    } else {
      cleanup.splice(disposeIndex, 1)
      mounted.cleanup()
    }

    expect(current.stop).toHaveBeenCalledOnce()
    expect(video?.srcObject).toBeNull()
  })

  it.each(
    (['camera', 'upload'] as const).flatMap((stage) =>
      (['disable', 'disable and re-enable', 'reset', 'replacement'] as const).map((change) => ({ stage, change })),
    ),
  )('does not report a $stage failure after $change', async ({ stage, change }) => {
    const { mounted, request, toastError, error } = stage === 'camera' ? await startCamera() : await startUpload()

    if (change.startsWith('disable')) {
      mounted.setProps({ disabled: true })
      await mounted.flush()
      if (change === 'disable and re-enable') mounted.setProps({ disabled: false })
    }
    if (change === 'reset') findButton(mounted.host, 'Remove photo')?.click()
    if (change === 'replacement') mounted.model.value = replacement
    await mounted.flush()
    request.reject(error)
    await mounted.flush()

    if (stage === 'upload') {
      expect(mounted.model.value).toEqual(change === 'reset' ? null : change === 'replacement' ? replacement : stored)
    }
    expect(toastError).not.toHaveBeenCalled()
  })
})
