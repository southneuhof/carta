import ExcelJS from 'exceljs'
import { exportCellText, exportSheetName, type ExportCell, type ExportDocument } from './document'
import { prepareDocument, type ExportStyles, type PageOrientation } from './print'
import { discoverSheets, worksheetName, XLSX_ATTR } from './sheets'
import {
  BORDER_SIDES, checkXlsxValue, parseXlsxValue,
  type WorkbookBorder, type WorkbookCellStyle, type WorkbookDocument, type WorkbookImage, type WorkbookSheet,
} from './workbook'

const DEFAULT_MIN_COL_WIDTH = 8
const DEFAULT_MAX_COL_WIDTH = 60

function positive(value: string | null, fallback: number): number {
  if (value === null) return fallback
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0) throw new Error(`Invalid spreadsheet dimension: ${value}`)
  return number
}

function color(value: string): string | undefined {
  if (!value || value === 'transparent') return undefined
  const hex = /^#([0-9a-f]{6})$/i.exec(value)
  if (hex?.[1]) return hex[1].toUpperCase()
  const rgb = /^rgba?\(\s*(\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)(?:[, /]+([\d.]+%?))?\s*\)$/.exec(value)
  if (!rgb) return undefined
  if (rgb[4] !== undefined) {
    const alpha = rgb[4].endsWith('%') ? Number.parseFloat(rgb[4]) / 100 : Number(rgb[4])
    if (Number.isFinite(alpha) && alpha <= 0) return undefined
  }
  return [rgb[1], rgb[2], rgb[3]].map(channel => Math.min(255, Number(channel)).toString(16).padStart(2, '0')).join('').toUpperCase()
}

function cellStyle(cell: HTMLTableCellElement, css: CSSStyleDeclaration | undefined): WorkbookCellStyle {
  if (!css) return {}
  const alignment = css.textAlign === 'end' ? (css.direction === 'rtl' ? 'left' : 'right') : css.textAlign === 'start' ? (css.direction === 'rtl' ? 'right' : 'left') : css.textAlign
  const horizontal = alignment === 'center' || alignment === 'right' || alignment === 'justify' ? alignment : 'left'
  const vertical = css.verticalAlign === 'top' || css.verticalAlign === 'bottom' ? css.verticalAlign : 'middle'
  const borders: Partial<Record<(typeof BORDER_SIDES)[number], WorkbookBorder>> = {}
  for (const side of BORDER_SIDES) {
    const style = css.getPropertyValue(`border-${side}-style`)
    const width = Number.parseFloat(css.getPropertyValue(`border-${side}-width`))
    const borderColor = color(css.getPropertyValue(`border-${side}-color`))
    if (style !== 'none' && width > 0 && borderColor) {
      borders[side] = { color: borderColor, style: style === 'dashed' || style === 'dotted' || style === 'double' ? style : width >= 3 ? 'thick' : width >= 2 ? 'medium' : 'thin' }
    }
  }
  const fontColor = color(css.color)
  let background = color(css.backgroundColor)
  let ancestor = cell.parentElement
  while (!background && ancestor && ancestor.tagName !== 'BODY' && ancestor.tagName !== 'HTML') {
    const parentCss = cell.ownerDocument.defaultView?.getComputedStyle(ancestor)
    if (parentCss) background = color(parentCss.backgroundColor)
    ancestor = ancestor.parentElement
  }
  return {
    fontName: css.fontFamily.split(',')[0]?.replace(/['"]/g, '') || 'Arial',
    fontSize: Number.parseFloat(css.fontSize) * 0.75 || 11,
    bold: css.fontWeight === 'bold' || Number(css.fontWeight) >= 600,
    italic: css.fontStyle === 'italic', horizontal, vertical,
    wrap: css.whiteSpace !== 'nowrap', borders,
    ...(fontColor ? { color: fontColor } : {}), ...(background ? { background } : {}),
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunks: string[] = []
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 0x8000)))
  }
  return btoa(chunks.join(''))
}

async function imageData(image: HTMLImageElement, signal?: AbortSignal): Promise<Pick<WorkbookImage, 'data' | 'extension'>> {
  const response = await fetch(image.currentSrc || image.src, { signal: signal ?? null })
  if (!response.ok) throw new Error(`Unable to load export image: ${image.src}`)
  const blob = await response.blob()
  const extension = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpeg' : blob.type === 'image/gif' ? 'gif' : undefined
  if (!extension) throw new Error(`Unsupported XLSX image format: ${blob.type}. Use PNG, JPEG, or GIF.`)
  return { data: `data:${blob.type};base64,${bytesToBase64(new Uint8Array(await blob.arrayBuffer()))}`, extension }
}

function emptySheetError(name: string) {
  return new Error(`Worksheet ${name} contains no table cells.`)
}

export async function extractWorkbook(target: HTMLElement, signal?: AbortSignal): Promise<WorkbookDocument> {
  signal?.throwIfAborted()
  const document: WorkbookDocument = { sheets: [], diagnostics: [] }
  const view = target.ownerDocument.defaultView
  const TableCtor = view?.HTMLTableElement ?? HTMLTableElement
  for (const { element: root, name } of discoverSheets(target)) {
    signal?.throwIfAborted()
    const sheet: WorkbookSheet = {
      name, cells: [], columns: [], rows: [], images: [], tables: [],
      frozenRows: positive(root.getAttribute(XLSX_ATTR.frozenRows), 0),
      frozenColumns: positive(root.getAttribute(XLSX_ATTR.frozenColumns), 0),
    }
    const tables = root.matches('table') ? [root] : root.querySelectorAll('table')
    let rowOffset = 0
    if (root.querySelector('table table')) throw new Error(`Nested HTML tables are not supported in worksheet ${name}. Use separate tables.`)
    for (const table of tables) {
      if (!(table instanceof TableCtor)) continue
      const occupied = new Set<string>()
      const startRow = rowOffset
      let columnCount = 0
      const columnElements = [...table.querySelectorAll('col')]
      const measuredCells: { element: HTMLTableCellElement; css: CSSStyleDeclaration | undefined; row: number; column: number; rowSpan: number; columnSpan: number }[] = []
      for (const [localRow, row] of [...table.rows].entries()) {
        signal?.throwIfAborted()
        const rowNumber = startRow + localRow + 1
        let column = 1
        let imageHeight = 0
        for (const element of [...row.cells]) {
          while (occupied.has(`${rowNumber}:${column}`)) column++
          const rowSpan = element.rowSpan || table.rows.length - localRow
          const columnSpan = element.colSpan
          const css = view?.getComputedStyle(element)
          measuredCells.push({ element, css, row: rowNumber, column, rowSpan, columnSpan })
          const raw = element.getAttribute(XLSX_ATTR.value)
          const hyperlink = element.getAttribute(XLSX_ATTR.link) ?? element.querySelector('a[href]')?.getAttribute('href')
          const format = element.getAttribute(XLSX_ATTR.format)
          if (css && ((css.transform && css.transform !== 'none') || (css.backgroundImage && css.backgroundImage !== 'none') || (css.boxShadow && css.boxShadow !== 'none'))) {
            document.diagnostics.push({ code: 'unsupported-css', message: 'Transforms, background images and shadows have no XLSX cell equivalent and were omitted.', sheet: name, cell: `${rowNumber}:${column}` })
          }
          sheet.cells.push({
            row: rowNumber, column,
            value: raw === null ? element.innerText ?? element.textContent ?? '' : parseXlsxValue(raw),
            rowSpan, columnSpan, style: cellStyle(element, css),
            ...(format ? { numberFormat: format } : {}),
            ...(hyperlink ? { hyperlink: new URL(hyperlink, element.baseURI).href } : {}),
          })
          for (let r = rowNumber; r < rowNumber + rowSpan; r++) for (let c = column; c < column + columnSpan; c++) {
            const key = `${r}:${c}`
            if (occupied.has(key)) throw new Error(`Overlapping merge in ${name} at row ${r}, column ${c}`)
            occupied.add(key)
          }
          const rect = element.getBoundingClientRect()
          const textWidth = Math.min(420, Math.max(64, (element.textContent?.length ?? 0) * 7 + 18))
          const measured = rect.width > 0 ? rect.width : textWidth
          for (let c = column; c < column + columnSpan; c++) {
            const col = columnElements[c - 1]
            const min = positive(col?.getAttribute(XLSX_ATTR.minWidth) ?? null, DEFAULT_MIN_COL_WIDTH)
            const max = positive(col?.getAttribute(XLSX_ATTR.maxWidth) ?? null, DEFAULT_MAX_COL_WIDTH)
            const width = positive(col?.getAttribute(XLSX_ATTR.width) ?? null, Math.min(max, Math.max(min, (measured / columnSpan - 5) / 7)))
            const old = sheet.columns[c - 1]
            const numFmt = col?.getAttribute(XLSX_ATTR.format)
            sheet.columns[c - 1] = { width: Math.max(old?.width ?? 0, width), ...(numFmt ? { numberFormat: numFmt } : {}) }
          }
          for (const image of element.querySelectorAll('img')) {
            const geometry = image.getBoundingClientRect()
            imageHeight = Math.max(imageHeight, geometry.height || image.height || image.naturalHeight)
            sheet.images.push({ ...await imageData(image, signal), row: rowNumber, column, width: geometry.width || image.width || image.naturalWidth, height: geometry.height || image.height || image.naturalHeight })
          }
          column += columnSpan
        }
        columnCount = Math.max(columnCount, column - 1)
        sheet.rows[rowNumber - 1] = { height: Math.max(15, row.getBoundingClientRect().height * 0.75, imageHeight * 0.75) }
      }
      if (view && 'CanvasRenderingContext2D' in view) {
        const context = target.ownerDocument.createElement('canvas').getContext('2d')
        for (const { element, css, row, column, rowSpan, columnSpan } of measuredCells) {
          if (!context || !css || css.whiteSpace === 'nowrap') continue
          context.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
          const padding = Number.parseFloat(css.paddingLeft || '0') + Number.parseFloat(css.paddingRight || '0')
          let width = -padding
          for (let c = column; c < column + columnSpan; c++) width += (sheet.columns[c - 1]?.width ?? DEFAULT_MIN_COL_WIDTH) * 7 + 5
          let lines = 1
          let line = ''
          for (const word of (element.innerText ?? element.textContent ?? '').split(/\s+/)) {
            const next = line ? `${line} ${word}` : word
            if (line && context.measureText(next).width > Math.max(1, width)) { lines++; line = word } else line = next
          }
          const lineHeight = Number.parseFloat(css.lineHeight) || Number.parseFloat(css.fontSize) * 1.2
          const height = (lines * lineHeight + Number.parseFloat(css.paddingTop || '0') + Number.parseFloat(css.paddingBottom || '0')) * 0.75 / rowSpan
          for (let r = row; r < row + rowSpan; r++) sheet.rows[r - 1] = { height: Math.max(sheet.rows[r - 1]?.height ?? 15, height) }
        }
      }
      const tableName = table.getAttribute(XLSX_ATTR.table)
      if (tableName) {
        if (sheet.cells.some(cell => cell.row > startRow && ((cell.rowSpan ?? 1) > 1 || (cell.columnSpan ?? 1) > 1))) throw new Error(`Native Excel table ${tableName} cannot contain merged cells.`)
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(tableName) || /^[A-Za-z]+\d+$/.test(tableName)) throw new Error(`Invalid native Excel table name: ${tableName}`)
        sheet.tables.push({ name: tableName, row: startRow + 1, column: 1, rowCount: table.rows.length, columnCount, filters: table.getAttribute(XLSX_ATTR.filters) !== 'false' })
      }
      rowOffset += table.rows.length + 1
    }
    if (!sheet.cells.length) throw emptySheetError(name)
    sheet.rows = Array.from({ length: sheet.rows.length }, (_, index) => sheet.rows[index] ?? { height: 15 })
    document.sheets.push(sheet)
  }
  signal?.throwIfAborted()
  return document
}

function workbookFromExport(document: ExportDocument, baseURI?: string): WorkbookDocument {
  const sheet: WorkbookSheet = {
    name: exportSheetName(document),
    cells: [], columns: [], rows: [], images: [], tables: [], frozenRows: 0, frozenColumns: 0,
  }
  function addCell(row: number, column: number, cell: ExportCell, bold = false) {
    const text = exportCellText(cell)
    const { align, hyperlink, numberFormat } = cell
    const horizontal = align === 'start' ? 'left' : align === 'end' ? 'right' : align
    sheet.cells.push({
      row, column, value: cell.value === undefined ? cell.text ?? null : cell.value,
      ...(numberFormat ? { numberFormat } : {}),
      ...(hyperlink ? { hyperlink: baseURI ? new URL(hyperlink, baseURI).href : hyperlink, hyperlinkText: text } : {}),
      ...(bold || horizontal ? { style: { bold, ...(horizontal ? { horizontal } : {}) } } : {}),
    })
    const width = Math.max(sheet.columns[column - 1]?.width ?? DEFAULT_MIN_COL_WIDTH, Math.min(DEFAULT_MAX_COL_WIDTH, text.length + 2))
    sheet.columns[column - 1] = { width }
  }
  if (document.kind === 'table') {
    for (const [column, { label }] of document.columns.entries()) addCell(1, column + 1, { value: label }, true)
    for (const [row, { cells }] of document.rows.entries()) {
      for (const [column, { id }] of document.columns.entries()) {
        const cell = Object.hasOwn(cells, id) ? cells[id] : undefined
        if (cell) addCell(row + 2, column + 1, cell)
      }
    }
  } else {
    for (const [row, field] of document.fields.entries()) {
      addCell(row + 1, 1, { value: field.label }, true)
      addCell(row + 1, 2, field)
    }
  }
  if (!sheet.cells.length) throw emptySheetError(sheet.name)
  return { sheets: [sheet], diagnostics: [] }
}

export interface WriteXlsxOptions { orientation?: PageOrientation; signal?: AbortSignal }
export async function writeXlsx(document: WorkbookDocument | ExportDocument, options: WriteXlsxOptions = {}): Promise<Uint8Array> {
  const { orientation, signal } = options
  signal?.throwIfAborted()
  const { sheets } = 'kind' in document ? workbookFromExport(document) : document
  const workbook = new ExcelJS.Workbook()
  workbook.calcProperties.fullCalcOnLoad = true
  for (const model of sheets) {
    const sheet = workbook.addWorksheet(worksheetName(model.name))
    if (orientation) sheet.pageSetup.orientation = orientation
    if (model.frozenRows || model.frozenColumns) sheet.views = [{ state: 'frozen', xSplit: model.frozenColumns, ySplit: model.frozenRows }]
    for (const [index, column] of model.columns.entries()) {
      sheet.getColumn(index + 1).width = column.width
      if (column.numberFormat) sheet.getColumn(index + 1).numFmt = column.numberFormat
    }
    for (const [index, row] of model.rows.entries()) sheet.getRow(index + 1).height = row.height
    for (const cell of model.cells) {
      checkXlsxValue(cell.value)
      const output = sheet.getCell(cell.row, cell.column)
      output.value = cell.hyperlink ? { text: cell.hyperlinkText ?? exportCellText(cell), hyperlink: cell.hyperlink } : cell.value
      if (cell.numberFormat) output.numFmt = cell.numberFormat
      if (cell.style) {
        const style = cell.style
        output.font = { ...(style.fontName ? { name: style.fontName } : {}), ...(style.fontSize ? { size: style.fontSize } : {}), bold: style.bold ?? false, italic: style.italic ?? false, ...(style.color ? { color: { argb: `FF${style.color}` } } : {}) }
        output.alignment = { horizontal: style.horizontal ?? 'left', vertical: style.vertical ?? 'middle', wrapText: style.wrap ?? true }
        if (style.background) output.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${style.background}` } }
        for (const side of BORDER_SIDES) {
          const border = style.borders?.[side]
          if (border) output.border = { ...output.border, [side]: { style: border.style, color: { argb: `FF${border.color}` } } }
        }
      }
      if ((cell.rowSpan ?? 1) > 1 || (cell.columnSpan ?? 1) > 1) sheet.mergeCells(cell.row, cell.column, cell.row + (cell.rowSpan ?? 1) - 1, cell.column + (cell.columnSpan ?? 1) - 1)
    }
    for (const table of model.tables) {
      const columns = Array.from({ length: table.columnCount }, (_, i) => ({ name: sheet.getCell(table.row, table.column + i).text, filterButton: table.filters }))
      if (new Set(columns.map(column => column.name)).size !== columns.length || columns.some(column => !column.name)) throw new Error(`Native Excel table ${table.name} requires unique, non-empty column headers.`)
      const rows = Array.from({ length: table.rowCount - 1 }, (_, r) => Array.from({ length: table.columnCount }, (_, c) => sheet.getCell(table.row + r + 1, table.column + c).value))
      sheet.addTable({
        name: table.name, ref: sheet.getCell(table.row, table.column).address, headerRow: true, totalsRow: false,
        style: { theme: null, showRowStripes: false } as unknown as ExcelJS.TableStyleProperties,
        columns, rows,
      })
    }
    for (const image of model.images) {
      const id = workbook.addImage({ base64: image.data, extension: image.extension })
      sheet.addImage(id, { tl: { col: image.column - 1, row: image.row - 1 }, ext: { width: image.width, height: image.height }, editAs: 'oneCell' })
    }
  }
  signal?.throwIfAborted()
  const bytes = await workbook.xlsx.writeBuffer()
  signal?.throwIfAborted()
  return new Uint8Array(bytes)
}

export interface DownloadXlsxOptions extends WriteXlsxOptions { filename?: string; styles?: ExportStyles; layoutWidth?: number }
export async function downloadXlsx(target: HTMLElement | ExportDocument | WorkbookDocument, options: DownloadXlsxOptions = {}): Promise<void> {
  const { signal, styles, layoutWidth = 1024 } = options
  signal?.throwIfAborted()
  const owner = 'nodeType' in target ? target.ownerDocument : document
  let workbook: WorkbookDocument
  if ('nodeType' in target) {
    const prepared = await prepareDocument({ target, layoutWidth, ...(styles ? { styles } : {}), ...(signal ? { signal } : {}) })
    try {
      workbook = await extractWorkbook(prepared.target, signal)
    } finally {
      prepared.dispose()
    }
  } else {
    workbook = 'kind' in target ? workbookFromExport(target, owner.baseURI) : target
  }
  const bytes = await writeXlsx(workbook, options)
  signal?.throwIfAborted()
  const blob = new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const anchor = owner.createElement('a')
  anchor.href = url
  anchor.download = options.filename ?? 'export.xlsx'
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
