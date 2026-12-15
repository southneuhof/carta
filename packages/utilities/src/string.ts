export const titleCase = (s: string) =>
  s.replace(/^[-_]*(.)/, (_, c: string) => c.toUpperCase()).replace(/[-_]+(.)/g, (_, c: string) => ' ' + c.toUpperCase())

export const truncate = (str: string, n: number) =>
  n <= 0 ? '' : str.length > n ? str.slice(0, n - 1) + '\u2026' : str

export const parseCode = (text: string) =>
  text.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_\s]/g, '').replace(/[\s_]+/g, '_')
