import ExcelJS from 'exceljs'
import {
  BORDER_SIDES, checkXlsxValue, discoverSheets, exportCellText, exportSheetName, parseXlsxValue, worksheetName, XLSX_ATTR,
  type ExportCell, type ExportDocument, type WorkbookBorder, type WorkbookCellStyle, type WorkbookDocument, type WorkbookImage, type WorkbookSheet,
} from './model'
import { prepareDocument, type ExportStyles, type PageOrientation } from './print'

const MIN_COL_WIDTH = 8, MAX_COL_WIDTH = 60
const IMAGE_EXT: Record<string, WorkbookImage['extension']> = { 'image/png': 'png', 'image/jpeg': 'jpeg', 'image/gif': 'gif' }
const px = (value: string) => Number.parseFloat(value || '0') || 0
const emptySheetError = (name: string) => new Error(`Worksheet ${name} contains no table cells.`)

function positive(value: string | null, fallback: number): number {
  if (value === null) return fallback
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) throw new Error(`Invalid spreadsheet dimension: ${value}`)
  return n
}

function color(value: string): string | undefined {
  if (!value || value === 'transparent') return undefined
  const hex = /^#([0-9a-f]{6})$/i.exec(value)
  if (hex?.[1]) return hex[1].toUpperCase()
  const rgb = /^rgba?\(\s*(\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)(?:[, /]+([\d.]+%?))?\s*\)$/.exec(value)
  if (!rgb) return undefined
  const alpha = rgb[4] !== undefined ? (rgb[4].endsWith('%') ? Number.parseFloat(rgb[4]) / 100 : Number(rgb[4])) : 1
  if (Number.isFinite(alpha) && alpha <= 0) return undefined
  return [rgb[1], rgb[2], rgb[3]].map((c) => Math.min(255, Number(c)).toString(16).padStart(2, '0')).join('').toUpperCase()
}

function cellStyle(cell: HTMLTableCellElement, css: CSSStyleDeclaration | undefined): WorkbookCellStyle {
  if (!css) return {}
  const align = css.textAlign === 'end' ? (css.direction === 'rtl' ? 'left' : 'right') : css.textAlign === 'start' ? (css.direction === 'rtl' ? 'right' : 'left') : css.textAlign
  const horizontal = align === 'center' || align === 'right' || align === 'justify' ? align : 'left'
  const vertical = css.verticalAlign === 'top' || css.verticalAlign === 'bottom' ? css.verticalAlign : 'middle'
  const borders: Partial<Record<(typeof BORDER_SIDES)[number], WorkbookBorder>> = {}
  for (const side of BORDER_SIDES) {
    const style = css.getPropertyValue(`border-${side}-style`), width = px(css.getPropertyValue(`border-${side}-width`)), borderColor = color(css.getPropertyValue(`border-${side}-color`))
    if (style !== 'none' && width > 0 && borderColor) {
      borders[side] = { color: borderColor, style: style === 'dashed' || style === 'dotted' || style === 'double' ? style : width >= 3 ? 'thick' : width >= 2 ? 'medium' : 'thin' }
    }
  }
  const fontColor = color(css.color)
  let background = color(css.backgroundColor)
  for (let el = cell.parentElement; !background && el && el.tagName !== 'BODY' && el.tagName !== 'HTML'; el = el.parentElement) {
    const parentCss = cell.ownerDocument.defaultView?.getComputedStyle(el)
    if (parentCss) background = color(parentCss.backgroundColor)
  }
  return {
    fontName: css.fontFamily.split(',')[0]?.replace(/['"]/g, '') || 'Arial',
    fontSize: px(css.fontSize) * 0.75 || 11,
    bold: css.fontWeight === 'bold' || Number(css.fontWeight) >= 600,
    italic: css.fontStyle === 'italic', horizontal, vertical, wrap: css.whiteSpace !== 'nowrap', borders,
    ...(fontColor ? { color: fontColor } : {}), ...(background ? { background } : {}),
  }
}

async function imageData(image: HTMLImageElement, signal?: AbortSignal): Promise<Pick<WorkbookImage, 'data' | 'extension'>> {
  const response = await fetch(image.currentSrc || image.src, { signal: signal ?? null })
  if (!response.ok) throw new Error(`Unable to load export image: ${image.src}`)
  const blob = await response.blob()
  const extension = IMAGE_EXT[blob.type]
  if (!extension) throw new Error(`Unsupported XLSX image format: ${blob.type}. Use PNG, JPEG, or GIF.`)
  const bytes = new Uint8Array(await blob.arrayBuffer()), chunks: string[] = []
  for (let i = 0; i < bytes.length; i += 0x8000) chunks.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)))
  return { data: `data:${blob.type};base64,${btoa(chunks.join(''))}`, extension }
}

export async function extractWorkbook(target: HTMLElement, signal?: AbortSignal): Promise<WorkbookDocument> {
  signal?.throwIfAborted()
  const document: WorkbookDocument = { sheets: [], diagnostics: [] }
  const view = target.ownerDocument.defaultView
  for (const { element: root, name } of discoverSheets(target)) {
    signal?.throwIfAborted()
    if (root.querySelector('table table')) throw new Error(`Nested HTML tables are not supported in worksheet ${name}. Use separate tables.`)
    const sheet: WorkbookSheet = {
      name, cells: [], columns: [], rows: [], images: [], tables: [],
      frozenRows: positive(root.getAttribute(XLSX_ATTR.frozenRows), 0), frozenColumns: positive(root.getAttribute(XLSX_ATTR.frozenColumns), 0),
    }
    let rowOffset = 0
    for (const table of root.matches('table') ? [root as HTMLTableElement] : root.querySelectorAll<HTMLTableElement>('table')) {
      const occupied = new Set<string>(), startRow = rowOffset, cols = [...table.querySelectorAll('col')]
      const measured: { element: HTMLTableCellElement; css: CSSStyleDeclaration | undefined; row: number; column: number; rowSpan: number; columnSpan: number }[] = []
      let columnCount = 0
      for (const [localRow, row] of [...table.rows].entries()) {
        signal?.throwIfAborted()
        const rowNumber = startRow + localRow + 1
        let column = 1, imageHeight = 0
        for (const el of [...row.cells]) {
          while (occupied.has(`${rowNumber}:${column}`)) column++
          const rowSpan = el.rowSpan || table.rows.length - localRow, columnSpan = el.colSpan, css = view?.getComputedStyle(el)
          measured.push({ element: el, css, row: rowNumber, column, rowSpan, columnSpan })
          const raw = el.getAttribute(XLSX_ATTR.value), format = el.getAttribute(XLSX_ATTR.format)
          const hyperlink = el.getAttribute(XLSX_ATTR.link) ?? el.querySelector('a[href]')?.getAttribute('href')
          if (css && [css.transform, css.backgroundImage, css.boxShadow].some((v) => v && v !== 'none')) {
            document.diagnostics.push({ code: 'unsupported-css', message: 'Transforms, background images and shadows have no XLSX cell equivalent and were omitted.', sheet: name, cell: `${rowNumber}:${column}` })
          }
          sheet.cells.push({
            row: rowNumber, column, value: raw === null ? el.innerText ?? el.textContent ?? '' : parseXlsxValue(raw),
            rowSpan, columnSpan, style: cellStyle(el, css),
            ...(format ? { numberFormat: format } : {}), ...(hyperlink ? { hyperlink: new URL(hyperlink, el.baseURI).href } : {}),
          })
          for (let r = rowNumber; r < rowNumber + rowSpan; r++) for (let c = column; c < column + columnSpan; c++) {
            const key = `${r}:${c}`
            if (occupied.has(key)) throw new Error(`Overlapping merge in ${name} at row ${r}, column ${c}`)
            occupied.add(key)
          }
          const rectW = el.getBoundingClientRect().width
          const cellW = rectW > 0 ? rectW : Math.min(420, Math.max(64, (el.textContent?.length ?? 0) * 7 + 18))
          for (let c = column; c < column + columnSpan; c++) {
            const col = cols[c - 1], numFmt = col?.getAttribute(XLSX_ATTR.format)
            const min = positive(col?.getAttribute(XLSX_ATTR.minWidth) ?? null, MIN_COL_WIDTH)
            const max = positive(col?.getAttribute(XLSX_ATTR.maxWidth) ?? null, MAX_COL_WIDTH)
            const width = positive(col?.getAttribute(XLSX_ATTR.width) ?? null, Math.min(max, Math.max(min, (cellW / columnSpan - 5) / 7)))
            sheet.columns[c - 1] = { width: Math.max(sheet.columns[c - 1]?.width ?? 0, width), ...(numFmt ? { numberFormat: numFmt } : {}) }
          }
          for (const img of el.querySelectorAll('img')) {
            const rect = img.getBoundingClientRect(), height = rect.height || img.height || img.naturalHeight
            imageHeight = Math.max(imageHeight, height)
            sheet.images.push({ ...await imageData(img, signal), row: rowNumber, column, width: rect.width || img.width || img.naturalWidth, height })
          }
          column += columnSpan
        }
        columnCount = Math.max(columnCount, column - 1)
        sheet.rows[rowNumber - 1] = { height: Math.max(15, row.getBoundingClientRect().height * 0.75, imageHeight * 0.75) }
      }
      const ctx = view && 'CanvasRenderingContext2D' in view ? target.ownerDocument.createElement('canvas').getContext('2d') : null
      if (ctx) {
        for (const { element, css, row, column, rowSpan, columnSpan } of measured) {
          if (!css || css.whiteSpace === 'nowrap') continue
          ctx.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
          let width = -(px(css.paddingLeft) + px(css.paddingRight)), lines = 1, line = ''
          for (let c = column; c < column + columnSpan; c++) width += (sheet.columns[c - 1]?.width ?? MIN_COL_WIDTH) * 7 + 5
          for (const word of (element.innerText ?? element.textContent ?? '').split(/\s+/)) {
            const next = line ? `${line} ${word}` : word
            if (line && ctx.measureText(next).width > Math.max(1, width)) { lines++; line = word } else line = next
          }
          const height = (lines * (px(css.lineHeight) || px(css.fontSize) * 1.2) + px(css.paddingTop) + px(css.paddingBottom)) * 0.75 / rowSpan
          for (let r = row; r < row + rowSpan; r++) sheet.rows[r - 1] = { height: Math.max(sheet.rows[r - 1]?.height ?? 15, height) }
        }
      }
      const tableName = table.getAttribute(XLSX_ATTR.table)
      if (tableName) {
        if (sheet.cells.some((c) => c.row > startRow && ((c.rowSpan ?? 1) > 1 || (c.columnSpan ?? 1) > 1))) throw new Error(`Native Excel table ${tableName} cannot contain merged cells.`)
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(tableName) || /^[A-Za-z]+\d+$/.test(tableName)) throw new Error(`Invalid native Excel table name: ${tableName}`)
        sheet.tables.push({ name: tableName, row: startRow + 1, column: 1, rowCount: table.rows.length, columnCount, filters: table.getAttribute(XLSX_ATTR.filters) !== 'false' })
      }
      rowOffset += table.rows.length + 1
    }
    if (!sheet.cells.length) throw emptySheetError(name)
    sheet.rows = Array.from({ length: sheet.rows.length }, (_, i) => sheet.rows[i] ?? { height: 15 })
    document.sheets.push(sheet)
  }
  signal?.throwIfAborted()
  return document
}

function workbookFromExport(document: ExportDocument, baseURI?: string): WorkbookDocument {
  const sheet: WorkbookSheet = { name: exportSheetName(document), cells: [], columns: [], rows: [], images: [], tables: [], frozenRows: 0, frozenColumns: 0 }
  const addCell = (row: number, column: number, cell: ExportCell, bold = false) => {
    const text = exportCellText(cell), horizontal = cell.align === 'start' ? 'left' : cell.align === 'end' ? 'right' : cell.align
    sheet.cells.push({
      row, column, value: cell.value === undefined ? cell.text ?? null : cell.value,
      ...(cell.numberFormat ? { numberFormat: cell.numberFormat } : {}),
      ...(cell.hyperlink ? { hyperlink: baseURI ? new URL(cell.hyperlink, baseURI).href : cell.hyperlink, hyperlinkText: text } : {}),
      ...(bold || horizontal ? { style: { bold, ...(horizontal ? { horizontal } : {}) } } : {}),
    })
    sheet.columns[column - 1] = { width: Math.max(sheet.columns[column - 1]?.width ?? MIN_COL_WIDTH, Math.min(MAX_COL_WIDTH, text.length + 2)) }
  }
  if (document.kind === 'table') {
    document.columns.forEach(({ label }, c) => addCell(1, c + 1, { value: label }, true))
    document.rows.forEach(({ cells }, r) => document.columns.forEach(({ id }, c) => { if (Object.hasOwn(cells, id) && cells[id]) addCell(r + 2, c + 1, cells[id]) }))
  } else {
    document.fields.forEach((field, r) => { addCell(r + 1, 1, { value: field.label }, true); addCell(r + 1, 2, field) })
  }
  if (!sheet.cells.length) throw emptySheetError(sheet.name)
  return { sheets: [sheet], diagnostics: [] }
}

export interface WriteXlsxOptions { orientation?: PageOrientation; signal?: AbortSignal }
export async function writeXlsx(document: WorkbookDocument | ExportDocument, { orientation, signal }: WriteXlsxOptions = {}): Promise<Uint8Array> {
  signal?.throwIfAborted()
  const { sheets } = 'kind' in document ? workbookFromExport(document) : document
  const workbook = new ExcelJS.Workbook()
  workbook.calcProperties.fullCalcOnLoad = true
  for (const model of sheets) {
    const sheet = workbook.addWorksheet(worksheetName(model.name))
    if (orientation) sheet.pageSetup.orientation = orientation
    if (model.frozenRows || model.frozenColumns) sheet.views = [{ state: 'frozen', xSplit: model.frozenColumns, ySplit: model.frozenRows }]
    model.columns.forEach((col, i) => { const t = sheet.getColumn(i + 1); t.width = col.width; if (col.numberFormat) t.numFmt = col.numberFormat })
    model.rows.forEach((row, i) => { sheet.getRow(i + 1).height = row.height })
    for (const cell of model.cells) {
      checkXlsxValue(cell.value)
      const out = sheet.getCell(cell.row, cell.column)
      out.value = cell.hyperlink ? { text: cell.hyperlinkText ?? exportCellText(cell), hyperlink: cell.hyperlink } : cell.value
      if (cell.numberFormat) out.numFmt = cell.numberFormat
      if (cell.style) {
        const s = cell.style
        out.font = { ...(s.fontName ? { name: s.fontName } : {}), ...(s.fontSize ? { size: s.fontSize } : {}), bold: s.bold ?? false, italic: s.italic ?? false, ...(s.color ? { color: { argb: `FF${s.color}` } } : {}) }
        out.alignment = { horizontal: s.horizontal ?? 'left', vertical: s.vertical ?? 'middle', wrapText: s.wrap ?? true }
        if (s.background) out.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${s.background}` } }
        if (s.borders) {
          const border: Partial<ExcelJS.Borders> = {}
          for (const side of BORDER_SIDES) if (s.borders[side]) border[side] = { style: s.borders[side].style, color: { argb: `FF${s.borders[side].color}` } }
          if (Object.keys(border).length) out.border = border
        }
      }
      if ((cell.rowSpan ?? 1) > 1 || (cell.columnSpan ?? 1) > 1) sheet.mergeCells(cell.row, cell.column, cell.row + (cell.rowSpan ?? 1) - 1, cell.column + (cell.columnSpan ?? 1) - 1)
    }
    for (const table of model.tables) {
      const columns = Array.from({ length: table.columnCount }, (_, i) => ({ name: sheet.getCell(table.row, table.column + i).text, filterButton: table.filters }))
      if (new Set(columns.map((c) => c.name)).size !== columns.length || columns.some((c) => !c.name)) throw new Error(`Native Excel table ${table.name} requires unique, non-empty column headers.`)
      const rows = Array.from({ length: table.rowCount - 1 }, (_, r) => Array.from({ length: table.columnCount }, (_, c) => sheet.getCell(table.row + r + 1, table.column + c).value))
      sheet.addTable({ name: table.name, ref: sheet.getCell(table.row, table.column).address, headerRow: true, totalsRow: false, style: { theme: null, showRowStripes: false } as unknown as ExcelJS.TableStyleProperties, columns, rows })
    }
    for (const img of model.images) {
      sheet.addImage(workbook.addImage({ base64: img.data, extension: img.extension }), { tl: { col: img.column - 1, row: img.row - 1 }, ext: { width: img.width, height: img.height }, editAs: 'oneCell' })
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
    try { workbook = await extractWorkbook(prepared.target, signal) } finally { prepared.dispose() }
  } else {
    workbook = 'kind' in target ? workbookFromExport(target, owner.baseURI) : target
  }
  const bytes = await writeXlsx(workbook, options)
  signal?.throwIfAborted()
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  Object.assign(owner.createElement('a'), { href: url, download: options.filename ?? 'export.xlsx' }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
