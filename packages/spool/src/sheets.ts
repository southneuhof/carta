export const XLSX_ATTR = {
  sheet: 'data-xlsx-sheet',
  frozenRows: 'data-xlsx-frozen-rows',
  frozenColumns: 'data-xlsx-frozen-columns',
  value: 'data-xlsx-value',
  format: 'data-xlsx-format',
  link: 'data-xlsx-link',
  width: 'data-xlsx-width',
  minWidth: 'data-xlsx-min-width',
  maxWidth: 'data-xlsx-max-width',
  table: 'data-xlsx-table',
  filters: 'data-xlsx-filters',
} as const

export const PRINT_ATTR = {
  header: 'data-print-header',
  footer: 'data-print-footer',
  break: 'data-print-break',
  keep: 'data-print-keep',
} as const

const sheetMarker = `[${XLSX_ATTR.sheet}]`

export function worksheetName(name: string): string {
  const sanitized = name
    .replace(/[\\/*?:[\]]/g, ' ')
    .replace(/^'+|'+$/g, '')
    .trim()
    .slice(0, 31)
    .replace(/'+$/g, '')
  return sanitized || 'Sheet'
}

export function discoverSheets(target: HTMLElement): { element: HTMLElement; name: string }[] {
  const roots = target.matches(sheetMarker) ? [target] : [...target.querySelectorAll<HTMLElement>(sheetMarker)].filter(element => {
    const parentSheet = element.parentElement?.closest(sheetMarker)
    return !parentSheet || !target.contains(parentSheet)
  })
  return (roots.length ? roots : [target]).map((element, index) => ({
    element,
    name: worksheetName(element.getAttribute(XLSX_ATTR.sheet) || `Sheet${index + 1}`),
  }))
}
