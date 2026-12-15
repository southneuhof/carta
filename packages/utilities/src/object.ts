export function groupBy<T extends Record<string, unknown>, K extends keyof T>(items: readonly T[], key: K): Record<string, T[]> {
  const grouped: Record<string, T[]> = Object.create(null)
  for (const item of items) (grouped[String(item[key])] ??= []).push(item)
  return grouped
}

export const MIME_TYPE_NAMES: Record<string, string> = {
  'application/pdf': 'PDF', 'image/png': 'PNG', 'image/jpeg': 'JPEG',
  'image/jpg': 'JPG', 'image/gif': 'GIF', 'image/webp': 'WEBP',
}

const PREVIEWABLE = new Set(Object.values(MIME_TYPE_NAMES).map((label) => label.toLowerCase()))

export const getFileExtension = (fileName: string) =>
  fileName.includes('.') ? fileName.slice(fileName.lastIndexOf('.') + 1).toLowerCase() : ''

export const isPreviewableExtension = (ext: string) => PREVIEWABLE.has(ext.toLowerCase())

export function dataURItoBlob(dataURI: string) {
  const [header = '', encoded = ''] = dataURI.split(',', 2)
  const mime = header.split(':')[1]?.split(';')[0] ?? 'application/octet-stream'
  return new Blob([Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))], { type: mime })
}

export function debounce<T extends (...args: never[]) => void>(fn: T, ms = 300) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => fn.apply(this, args), ms)
  }
}

export const getObjectValue = (source: unknown, path: string): unknown =>
  path.replace(/\[(\w+)\]/g, '.$1').replace(/^\./, '').split('.').reduce<unknown>(
    (cur, key) => (cur != null && typeof cur === 'object' && key in cur ? (cur as Record<string, unknown>)[key] : undefined),
    source,
  )

export const sumArray = (numbers: readonly number[]) => numbers.reduce((sum, num) => sum + num, 0)

const COMPARATORS = {
  moreThan: (a: number, b: number) => a > b,
  lessThan: (a: number, b: number) => a < b,
  moreThanOrEqual: (a: number, b: number) => a >= b,
  lessThanOrEqual: (a: number, b: number) => a <= b,
}

export function indexCompare<T>(mode: keyof typeof COMPARATORS, values: readonly T[], value: T, reference: T): boolean {
  const index = values.indexOf(value)
  const referenceIndex = values.indexOf(reference)
  return index !== -1 && referenceIndex !== -1 && COMPARATORS[mode](index, referenceIndex)
}
