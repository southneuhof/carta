export type XlsxScalar = string | number | boolean | Date | null
export type XlsxValue = XlsxScalar | { formula: string; result?: string | number | boolean }
export const BORDER_SIDES = ['top', 'bottom', 'left', 'right'] as const
export type BorderSide = (typeof BORDER_SIDES)[number]

export const XLSX_ATTR = {
  sheet: 'data-xlsx-sheet', frozenRows: 'data-xlsx-frozen-rows', frozenColumns: 'data-xlsx-frozen-columns',
  value: 'data-xlsx-value', format: 'data-xlsx-format', link: 'data-xlsx-link',
  width: 'data-xlsx-width', minWidth: 'data-xlsx-min-width', maxWidth: 'data-xlsx-max-width',
  table: 'data-xlsx-table', filters: 'data-xlsx-filters',
} as const

export const PRINT_ATTR = {
  header: 'data-print-header', footer: 'data-print-footer', break: 'data-print-break', keep: 'data-print-keep',
} as const

export interface ExportCell { value?: XlsxValue; text?: string; numberFormat?: string; hyperlink?: string; class?: string; align?: 'start' | 'center' | 'end' }
export interface ExportColumn { id: string; label: string; class?: string }
export interface ExportRow { id?: string; cells: Record<string, ExportCell> }
export interface ExportTableDocument { kind: 'table'; title?: string; sheetName?: string; columns: readonly ExportColumn[]; rows: readonly ExportRow[] }
export interface ExportField extends ExportCell { id: string; label: string }
export interface ExportFieldsDocument { kind: 'fields'; title?: string; sheetName?: string; fields: readonly ExportField[] }
export type ExportDocument = ExportTableDocument | ExportFieldsDocument

export interface WorkbookBorder { color: string; style: 'thin' | 'medium' | 'thick' | 'dashed' | 'dotted' | 'double' }
export interface WorkbookCellStyle {
  fontName?: string; fontSize?: number; bold?: boolean; italic?: boolean; color?: string; background?: string
  horizontal?: 'left' | 'center' | 'right' | 'justify'; vertical?: 'top' | 'middle' | 'bottom'; wrap?: boolean
  borders?: Partial<Record<BorderSide, WorkbookBorder>>
}
export interface WorkbookCell {
  row: number; column: number; value: XlsxValue; rowSpan?: number; columnSpan?: number
  numberFormat?: string; hyperlink?: string; hyperlinkText?: string; style?: WorkbookCellStyle
}
export interface WorkbookImage { data: string; extension: 'png' | 'jpeg' | 'gif'; row: number; column: number; width: number; height: number }
export interface WorkbookSheet {
  name: string; cells: WorkbookCell[]; columns: { width: number; numberFormat?: string }[]; rows: { height: number }[]
  images: WorkbookImage[]; frozenRows: number; frozenColumns: number
  tables: { name: string; row: number; column: number; rowCount: number; columnCount: number; filters: boolean }[]
}
export interface WorkbookDocument {
  sheets: WorkbookSheet[]
  diagnostics: { code: string; message: string; sheet: string; cell?: string }[]
}

export const exportSheetName = (document: ExportDocument): string =>
  document.sheetName || (document.kind === 'table' ? 'Export' : 'Detail')

export function exportCellText(cell: ExportCell): string {
  if (cell.text !== undefined) return cell.text
  const { value } = cell
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return value.toLocaleDateString()
  return typeof value === 'object' ? (value.result === undefined ? '' : String(value.result)) : String(value)
}

export const worksheetName = (name: string): string =>
  name.replace(/[\\/*?:[\]]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31).replace(/'+$/g, '') || 'Sheet'

const sheetMarker = `[${XLSX_ATTR.sheet}]`

export function discoverSheets(target: HTMLElement): { element: HTMLElement; name: string }[] {
  const roots = target.matches(sheetMarker) ? [target] : [...target.querySelectorAll<HTMLElement>(sheetMarker)].filter((el) => {
    const parent = el.parentElement?.closest(sheetMarker)
    return !parent || !target.contains(parent)
  })
  return (roots.length ? roots : [target]).map((element, i) => ({
    element,
    name: worksheetName(element.getAttribute(XLSX_ATTR.sheet) || `Sheet${i + 1}`),
  }))
}

export function checkXlsxValue(value: XlsxValue): void {
  if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('XLSX numeric values must be finite.')
  if (value instanceof Date && !Number.isFinite(value.getTime())) throw new Error('XLSX dates must be valid.')
  if (typeof value === 'object' && value !== null && !(value instanceof Date)) {
    if (!value.formula.trim()) throw new Error('XLSX formulas must be non-empty.')
    if (typeof value.result === 'number' && !Number.isFinite(value.result)) throw new Error('XLSX formula results must be finite.')
  }
}

export function serializeXlsxValue(value: XlsxValue): string {
  checkXlsxValue(value)
  return JSON.stringify(value instanceof Date ? { date: value.toISOString() } : value)
}

export function parseXlsxValue(input: string): XlsxValue {
  const v: unknown = JSON.parse(input)
  let parsed: XlsxValue | undefined
  if (v === null || typeof v === 'string' || typeof v === 'boolean' || typeof v === 'number') parsed = v
  else if (typeof v === 'object') {
    if ('date' in v && typeof v.date === 'string') parsed = new Date(v.date)
    else if ('formula' in v && typeof v.formula === 'string') {
      if (!('result' in v) || v.result === undefined) parsed = { formula: v.formula }
      else if (typeof v.result === 'string' || typeof v.result === 'boolean' || typeof v.result === 'number') parsed = { formula: v.formula, result: v.result }
    }
  }
  if (parsed === undefined) throw new Error('Invalid data-xlsx-value. Expected a scalar, {date: ISO string}, or {formula, result?}.')
  checkXlsxValue(parsed)
  return parsed
}
