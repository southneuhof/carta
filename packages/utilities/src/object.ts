export function groupBy<T extends Record<string, unknown>, K extends keyof T>(items: readonly T[], key: K): Record<string, T[]> {
  const grouped: Record<string, T[]> = Object.create(null)
  for (const item of items) {
    const bucket = String(item[key])
    ;(grouped[bucket] ??= []).push(item)
  }
  return grouped
}

const PREVIEWABLE_MEDIA: Readonly<Record<string, { ext: string; label: string }>> = {
  'application/pdf': { ext: 'pdf', label: 'PDF' },
  'image/png': { ext: 'png', label: 'PNG' },
  'image/jpeg': { ext: 'jpeg', label: 'JPEG' },
  'image/jpg': { ext: 'jpg', label: 'JPG' },
  'image/gif': { ext: 'gif', label: 'GIF' },
  'image/webp': { ext: 'webp', label: 'WEBP' },
}

export const MIME_TYPE_NAMES: Record<string, string> = Object.fromEntries(
  Object.entries(PREVIEWABLE_MEDIA).map(([mime, { label }]) => [mime, label]),
)

const PREVIEWABLE_EXTENSIONS = new Set(Object.values(PREVIEWABLE_MEDIA).map(({ ext }) => ext))

export function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.')
  return dot === -1 ? '' : fileName.slice(dot + 1).toLowerCase()
}

export function isPreviewableExtension(ext: string) {
  return PREVIEWABLE_EXTENSIONS.has(ext.toLowerCase())
}

export function dataURItoBlob(dataURI: string) {
  const [header = '', encoded = ''] = dataURI.split(',', 2)
  const mime = header.split(':')[1]?.split(';')[0] ?? 'application/octet-stream'
  const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0))
  return new Blob([bytes], { type: mime })
}

export function debounce<T extends (...args: never[]) => void>(fn: T, ms = 300) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => fn.apply(this, args), ms)
  }
}

export function getObjectValue(source: unknown, path: string): unknown {
  const segments = path.replace(/\[(\w+)\]/g, '.$1').replace(/^\./, '').split('.')
  let current: unknown = source
  for (const key of segments) {
    if (current == null || typeof current !== 'object' || !(key in current)) return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return current
}

export function sumArray(numbers: readonly number[]): number {
  return numbers.reduce((sum, num) => sum + num, 0)
}

export function indexCompare<T>(mode: 'moreThan' | 'lessThan' | 'moreThanOrEqual' | 'lessThanOrEqual', values: readonly T[], value: T, reference: T): boolean {
  const index = values.indexOf(value)
  const referenceIndex = values.indexOf(reference)
  if (index === -1 || referenceIndex === -1) return false
  switch (mode) {
    case 'moreThan':
      return index > referenceIndex
    case 'lessThan':
      return index < referenceIndex
    case 'moreThanOrEqual':
      return index >= referenceIndex
    case 'lessThanOrEqual':
      return index <= referenceIndex
  }
}
