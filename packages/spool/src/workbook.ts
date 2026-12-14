export type XlsxScalar = string | number | boolean | Date | null
export type XlsxValue = XlsxScalar | { formula: string; result?: string | number | boolean }

export const BORDER_SIDES = ['top', 'bottom', 'left', 'right'] as const
export type BorderSide = (typeof BORDER_SIDES)[number]

export interface WorkbookBorder {
  color: string
  style: 'thin' | 'medium' | 'thick' | 'dashed' | 'dotted' | 'double'
}

export interface WorkbookCellStyle {
  fontName?: string
  fontSize?: number
  bold?: boolean
  italic?: boolean
  color?: string
  background?: string
  horizontal?: 'left' | 'center' | 'right' | 'justify'
  vertical?: 'top' | 'middle' | 'bottom'
  wrap?: boolean
  borders?: Partial<Record<BorderSide, WorkbookBorder>>
}

export interface WorkbookCell {
  row: number
  column: number
  value: XlsxValue
  rowSpan?: number
  columnSpan?: number
  numberFormat?: string
  hyperlink?: string
  hyperlinkText?: string
  style?: WorkbookCellStyle
}

export interface WorkbookImage {
  data: string
  extension: 'png' | 'jpeg' | 'gif'
  row: number
  column: number
  width: number
  height: number
}

export interface WorkbookSheet {
  name: string
  cells: WorkbookCell[]
  columns: { width: number; numberFormat?: string }[]
  rows: { height: number }[]
  images: WorkbookImage[]
  frozenRows: number
  frozenColumns: number
  tables: { name: string; row: number; column: number; rowCount: number; columnCount: number; filters: boolean }[]
}

export interface WorkbookDocument {
  sheets: WorkbookSheet[]
  diagnostics: { code: string; message: string; sheet: string; cell?: string }[]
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
  const value: unknown = JSON.parse(input)
  let parsed: XlsxValue | undefined
  if (value === null || typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number') {
    parsed = value
  } else if (typeof value === 'object' && value !== null) {
    if ('date' in value && typeof value.date === 'string') {
      parsed = new Date(value.date)
    } else if ('formula' in value && typeof value.formula === 'string') {
      if (!('result' in value) || value.result === undefined) {
        parsed = { formula: value.formula }
      } else if (typeof value.result === 'string' || typeof value.result === 'boolean' || typeof value.result === 'number') {
        parsed = { formula: value.formula, result: value.result }
      }
    }
  }
  if (parsed === undefined) {
    throw new Error('Invalid data-xlsx-value. Expected a scalar, {date: ISO string}, or {formula, result?}.')
  }
  checkXlsxValue(parsed)
  return parsed
}
