import { computed, defineComponent, h, onScopeDispose, ref, shallowRef, toValue, type MaybeRefOrGetter, type PropType, type VNodeChild } from 'vue'
import {
  exportCellText, exportSheetName, PRINT_ATTR, serializeXlsxValue, XLSX_ATTR,
  type ExportCell, type ExportDocument, type ExportFieldsDocument, type ExportTableDocument, type XlsxValue,
} from '../model'
import { preparePrint, type ExportStyles, type PageOrientation, type PreparedPrint } from '../print'
import { downloadXlsx } from '../xlsx'

export interface UsePrintOptions {
  target: MaybeRefOrGetter<HTMLElement | null | undefined>; styles?: ExportStyles
  title?: MaybeRefOrGetter<string | undefined>; orientation?: PageOrientation
}

export function usePrint(options: UsePrintOptions) {
  const state = ref<'idle' | 'preparing' | 'ready' | 'printing' | 'error'>('idle')
  const error = shallowRef<unknown>(null)
  let current: PreparedPrint | undefined
  let controller: AbortController | undefined
  const dispose = () => { controller?.abort(); current?.dispose(); current = undefined; state.value = 'idle' }
  async function prepare() {
    dispose()
    const active = (controller = new AbortController())
    state.value = 'preparing'
    error.value = null
    try {
      const target = toValue(options.target)
      if (!target) throw new Error('The export target is not mounted.')
      const title = toValue(options.title)
      const result = await preparePrint({ target, signal: active.signal, ...(options.orientation ? { orientation: options.orientation } : {}), ...(options.styles ? { styles: options.styles } : {}), ...(title ? { title } : {}) })
      current = result
      state.value = 'ready'
      return result
    } catch (cause) {
      if (!active.signal.aborted) { error.value = cause; state.value = 'error' }
      throw cause
    }
  }
  async function print() {
    const prepared = await prepare()
    state.value = 'printing'
    prepared.frame.contentWindow?.addEventListener('afterprint', dispose, { once: true })
    try { prepared.print() } catch (cause) { dispose(); error.value = cause; state.value = 'error'; throw cause }
  }
  onScopeDispose(dispose)
  return { state, error, prepare, print, dispose }
}

export const PrintHeader = defineComponent({
  name: 'PrintHeader',
  props: { repeat: { type: String as PropType<'once' | 'every-page'>, default: 'once' } },
  setup: (props, { slots }) => () => h('header', { [PRINT_ATTR.header]: props.repeat }, slots.default?.()),
})

const printWrapper = (name: string, tag: string, attrs: Record<string, string>, withSlot = true) =>
  defineComponent({ name, setup: (_, { slots }) => () => h(tag, attrs, withSlot ? slots.default?.() : undefined) })

export const PrintFooter = printWrapper('PrintFooter', 'footer', { [PRINT_ATTR.footer]: 'every-page' })
export const PrintPageBreak = printWrapper('PrintPageBreak', 'div', { [PRINT_ATTR.break]: '', 'aria-hidden': 'true' }, false)
export const PrintKeepTogether = printWrapper('PrintKeepTogether', 'section', { [PRINT_ATTR.keep]: '' })

const cellMeta = (cell: ExportCell, xlsxMetadata: boolean) => ({
  class: cell.class, style: { textAlign: cell.align },
  ...(xlsxMetadata ? { [XLSX_ATTR.value]: cell.value === undefined ? undefined : serializeXlsxValue(cell.value), [XLSX_ATTR.format]: cell.numberFormat, [XLSX_ATTR.link]: cell.hyperlink } : {}),
})

const exportShell = (doc: ExportDocument, children: VNodeChild[]) =>
  h('table', { [XLSX_ATTR.sheet]: exportSheetName(doc) }, [doc.title ? h('caption', doc.title) : null, ...children])

export const ExportTable = defineComponent({
  name: 'ExportTable',
  props: { document: { type: Object as PropType<ExportTableDocument>, required: true }, xlsxMetadata: { type: Boolean, default: true } },
  setup: (props, { slots }) => () => exportShell(props.document, [
    h('thead', [h('tr', props.document.columns.map((col) => h('th', { scope: 'col', key: col.id, class: col.class }, col.label)))]),
    h('tbody', props.document.rows.map((row, index) => h('tr', { key: row.id ?? index }, props.document.columns.map((column) => {
      const cell = Object.hasOwn(row.cells, column.id) ? row.cells[column.id]! : { value: null }
      return h('td', { key: column.id, ...cellMeta(cell, props.xlsxMetadata) }, slots.cell?.({ row, column, cell, index }) ?? exportCellText(cell))
    })))),
  ]),
})

export const ExportFields = defineComponent({
  name: 'ExportFields',
  props: { document: { type: Object as PropType<ExportFieldsDocument>, required: true }, xlsxMetadata: { type: Boolean, default: true } },
  setup: (props, { slots }) => () => exportShell(props.document, [
    h('tbody', props.document.fields.map((field, index) => h('tr', { key: field.id }, [
      h('th', { scope: 'row' }, field.label),
      h('td', cellMeta(field, props.xlsxMetadata), slots.value?.({ field, index }) ?? exportCellText(field)),
    ]))),
  ]),
})

export const XlsxSheet = defineComponent({
  name: 'XlsxSheet',
  props: { name: { type: String, required: true }, frozenRows: { type: Number, default: 0 }, frozenColumns: { type: Number, default: 0 } },
  setup: (props, { slots }) => () => h('section', { [XLSX_ATTR.sheet]: props.name, ...(props.frozenRows ? { [XLSX_ATTR.frozenRows]: props.frozenRows } : {}), ...(props.frozenColumns ? { [XLSX_ATTR.frozenColumns]: props.frozenColumns } : {}) }, slots.default?.()),
})

export const XlsxCell = defineComponent({
  name: 'XlsxCell',
  props: { value: { type: [String, Number, Boolean, Date, Object] as PropType<XlsxValue>, default: undefined }, numberFormat: String, header: Boolean },
  setup: (props, { slots }) => () => h(props.header ? 'th' : 'td', { ...(props.value !== undefined ? { [XLSX_ATTR.value]: serializeXlsxValue(props.value) } : {}), ...(props.numberFormat ? { [XLSX_ATTR.format]: props.numberFormat } : {}) }, slots.default?.() ?? exportCellText({ value: props.value ?? null })),
})

export const XlsxColumn = defineComponent({
  name: 'XlsxColumn',
  props: { width: Number, minWidth: Number, maxWidth: Number, numberFormat: String },
  setup: (props) => () => h('col', { [XLSX_ATTR.width]: props.width, [XLSX_ATTR.minWidth]: props.minWidth, [XLSX_ATTR.maxWidth]: props.maxWidth, [XLSX_ATTR.format]: props.numberFormat }),
})

export const XlsxTable = defineComponent({
  name: 'XlsxTable',
  props: { name: String, filters: { type: Boolean, default: true } },
  setup: (props, { slots }) => () => h('table', props.name ? { [XLSX_ATTR.table]: props.name, [XLSX_ATTR.filters]: String(props.filters) } : {}, slots.default?.()),
})

export interface UseXlsxOptions {
  target: MaybeRefOrGetter<HTMLElement | null | undefined>; filename?: MaybeRefOrGetter<string>
  styles?: ExportStyles; orientation?: PageOrientation
}

export function useXlsx(options: UseXlsxOptions) {
  const pending = ref(false)
  const error = ref<Error | null>(null)
  let operation: Promise<void> | undefined
  let controller: AbortController | undefined
  const cancel = () => { controller?.abort(); controller = undefined }
  const download = (): Promise<void> => {
    if (operation) return operation
    const target = toValue(options.target)
    if (!target) { error.value = new Error('The XLSX export target is not mounted.'); return Promise.reject(error.value) }
    const active = (controller = new AbortController())
    pending.value = true
    error.value = null
    operation = downloadXlsx(target, { signal: active.signal, ...(options.orientation ? { orientation: options.orientation } : {}), ...(options.filename ? { filename: toValue(options.filename) } : {}), ...(options.styles ? { styles: options.styles } : {}) })
      .catch((cause: unknown) => {
        if (!active.signal.aborted) { const err = cause instanceof Error ? cause : new Error(String(cause)); error.value = err; throw err }
        throw cause
      })
      .finally(() => { if (controller === active) controller = undefined; pending.value = false; operation = undefined })
    return operation
  }
  onScopeDispose(cancel)
  return { download, cancel, pending: computed(() => pending.value), error: computed(() => error.value) }
}
