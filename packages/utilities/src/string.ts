export const titleCase = (s: string) =>
  s.replace(/^[-_]*(.)/, (_, c: string) => c.toUpperCase()).replace(/[-_]+(.)/g, (_, c: string) => ' ' + c.toUpperCase())

export function truncate(str: string, n: number) {
  if (n <= 0) return ''
  return str.length > n ? str.slice(0, n - 1) + '\u2026' : str
}

export function parseCode(text: string) {
  return text
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_\s]/g, '')
    .replace(/[\s_]+/g, '_')
}
