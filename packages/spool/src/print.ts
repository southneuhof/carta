import { PRINT_ATTR, XLSX_ATTR } from './model'

export type PageOrientation = 'portrait' | 'landscape'
export interface ExportStyles { mode: 'inherit' | 'isolated'; stylesheets?: readonly string[]; css?: string }
export interface PreparePrintOptions {
  target: HTMLElement; container?: HTMLElement; styles?: ExportStyles; title?: string
  signal?: AbortSignal; timeoutMs?: number; layoutWidth?: number; orientation?: PageOrientation
}
export interface PreparedPrint {
  readonly document: Document; readonly frame: HTMLIFrameElement; readonly target: HTMLElement
  print(): void; dispose(): void
}

const printCss = [
  '[data-spool-frame]{width:100%;border-collapse:collapse;table-layout:fixed;border:0}',
  '[data-spool-frame]>thead{display:table-header-group}[data-spool-frame]>tfoot{display:table-footer-group}',
  '[data-spool-frame]>thead,[data-spool-frame]>tfoot{break-inside:avoid}[data-spool-frame]>tbody>tr{break-inside:auto}',
  '[data-spool-frame]>thead>tr>td,[data-spool-frame]>tbody>tr>td,[data-spool-frame]>tfoot>tr>td{padding:0;border:0;vertical-align:top}',
  `[data-spool-footer]{position:fixed;bottom:0;left:0;right:0}[${PRINT_ATTR.break}]{height:0;break-before:page;page-break-before:always}`,
  `[${PRINT_ATTR.keep}]{break-inside:avoid;page-break-inside:avoid}[${XLSX_ATTR.sheet}]~[${XLSX_ATTR.sheet}]{break-before:page;page-break-before:always}`,
  'html,body{margin:0;min-height:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}',
  '[data-spool-context]{position:static!important;display:block!important;overflow:visible!important;transform:none!important;height:auto!important;min-height:0!important;max-height:none!important;width:auto!important}',
  '@media print{h1,h2,h3,h4,h5,h6{break-after:avoid-page;page-break-after:avoid}p{orphans:3;widows:3}li,tr,figure,img{break-inside:avoid-page;page-break-inside:avoid}thead{display:table-header-group}tfoot{display:table-footer-group}}',
].join('\n')

const copyAttributes = (source: Element, dest: Element) => {
  for (const { name, value } of source.attributes) dest.setAttribute(name, value)
}

function wrapWithAncestors(
  document: Document, start: HTMLElement | null, stop: HTMLElement | null, content: Node,
  options: { includeStop?: boolean; stripSheet?: boolean; markContext?: boolean },
): Node {
  let current = content
  for (let el = start; el; el = el.parentElement) {
    if (!options.includeStop && el === stop) break
    const shell = document.createElement(el.tagName)
    copyAttributes(el, shell)
    if (options.stripSheet) shell.removeAttribute(XLSX_ATTR.sheet)
    if (options.markContext) shell.setAttribute('data-spool-context', '')
    shell.append(current)
    current = shell
    if (options.includeStop && el === stop) break
  }
  return current
}

function group(doc: Document, name: 'thead' | 'tbody' | 'tfoot', content: Node): HTMLElement {
  const section = doc.createElement(name), row = doc.createElement('tr'), cell = doc.createElement('td')
  cell.append(content); row.append(cell); section.append(row)
  return section
}

function frameHelpers(document: Document, target: HTMLElement): Node {
  const headers = target.querySelectorAll<HTMLElement>(`[${PRINT_ATTR.header}="every-page"]`)
  const footers = target.querySelectorAll<HTMLElement>(`[${PRINT_ATTR.footer}="every-page"]`)
  if (headers.length > 1 || footers.length > 1) throw new Error('Spool supports one repeated header and one repeated footer per report.')
  const wrap = (el: HTMLElement | null) =>
    el ? wrapWithAncestors(document, el.parentElement, target, el, { includeStop: true, stripSheet: true }) as HTMLElement : null
  const [headerContent, footerContent] = [wrap(headers.item(0)), wrap(footers.item(0))]
  if (!headerContent && !footerContent) return target
  const wrapper = document.createElement('div')
  const table = document.createElement('table')
  table.setAttribute('data-spool-frame', '')
  table.setAttribute('role', 'presentation')
  if (headerContent) table.append(group(document, 'thead', headerContent))
  table.append(group(document, 'tbody', target))
  if (footerContent) {
    const reserve = document.importNode(footerContent, true)
    reserve.style.visibility = 'hidden'
    reserve.setAttribute('aria-hidden', 'true')
    table.append(group(document, 'tfoot', reserve))
    footerContent.setAttribute('data-spool-footer', '')
  }
  wrapper.append(table)
  if (footerContent) wrapper.append(footerContent)
  return wrapper
}

function copyLiveState(source: HTMLElement, clone: HTMLElement): HTMLElement {
  let result = clone
  const sources = [source, ...source.querySelectorAll('*')]
  const clones = [clone, ...clone.querySelectorAll('*')]
  for (const [i, orig] of sources.entries()) {
    const dest = clones[i]
    if (!dest) continue
    if (orig.tagName === 'INPUT') Object.assign(dest, { value: (orig as HTMLInputElement).value, checked: (orig as HTMLInputElement).checked })
    else if (orig.tagName === 'TEXTAREA') Object.assign(dest, { value: (orig as HTMLTextAreaElement).value, textContent: (orig as HTMLTextAreaElement).value })
    else if (orig.tagName === 'SELECT') (dest as HTMLSelectElement).selectedIndex = (orig as HTMLSelectElement).selectedIndex
    else if (orig.tagName === 'CANVAS') {
      const src = orig as HTMLCanvasElement
      const canvas = Object.assign(clone.ownerDocument.createElement('canvas'), { width: src.width, height: src.height })
      copyAttributes(src, canvas)
      canvas.getContext('2d')?.drawImage(src, 0, 0)
      if (dest === clone) result = canvas
      else dest.replaceWith(canvas)
    }
  }
  return result
}

function loaded(el: HTMLLinkElement | HTMLImageElement): Promise<void> {
  if ('naturalWidth' in el && el.complete) return el.naturalWidth ? Promise.resolve() : Promise.reject(new Error(`Unable to load export image: ${el.src}`))
  if ('href' in el && el.sheet) return Promise.resolve()
  return new Promise((resolve, reject) => {
    el.addEventListener('load', () => resolve(), { once: true })
    el.addEventListener('error', () => reject(new Error(`Unable to load export resource: ${'href' in el ? el.href : el.src}`)), { once: true })
  })
}

async function prepareFrame(
  options: PreparePrintOptions,
  customize?: (document: Document, clone: HTMLElement) => { css?: string; content: Node },
): Promise<PreparedPrint> {
  const { target, signal } = options
  if (!target.isConnected) throw new Error('The export target must be connected to a document.')
  signal?.throwIfAborted()
  const source = target.ownerDocument
  const container = options.container ?? source.body
  if (!container.isConnected) throw new Error('The export container must be connected to a document.')
  const frame = Object.assign(container.ownerDocument.createElement('iframe'), { title: options.title ?? 'Export' })
  frame.setAttribute('aria-hidden', 'true')
  Object.assign(frame.style, { position: 'fixed', left: '-100000px', top: '0', width: `${options.layoutWidth ?? (target.getBoundingClientRect().width || 1024)}px`, height: '800px', border: '0' })
  container.append(frame)
  const document = frame.contentDocument, window = frame.contentWindow
  if (!document || !window) { frame.remove(); throw new Error('Unable to create the export document.') }
  let disposed = false, timer: ReturnType<typeof setTimeout> | undefined, rejectOnAbort: (() => void) | undefined
  const dispose = () => { if (!disposed) { disposed = true; frame.remove() } }
  try {
    document.open(); document.write('<!doctype html><html><head></head><body></body></html>'); document.close()
    document.title = options.title ?? source.title
    document.head.append(Object.assign(document.createElement('base'), { href: source.baseURI }))
    const styles = options.styles ?? { mode: 'inherit' }
    if (styles.mode === 'inherit') {
      copyAttributes(source.documentElement, document.documentElement)
      copyAttributes(source.body, document.body)
      for (const sheet of source.querySelectorAll('style,link[rel="stylesheet"]')) document.head.append(sheet.cloneNode(true))
    }
    for (const href of styles.stylesheets ?? []) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }))
    const clone = copyLiveState(target, document.importNode(target, true))
    for (const script of clone.querySelectorAll('script')) script.remove()
    const customized = customize?.(document, clone) ?? { content: clone }
    const cssText = [customized.css, styles.css].filter(Boolean).join('\n')
    if (cssText) document.head.append(Object.assign(document.createElement('style'), { textContent: cssText }))
    document.body.append(styles.mode === 'inherit' ? wrapWithAncestors(document, target.parentElement, source.body, customized.content, { markContext: true }) : customized.content)
    const ready = Promise.all([
      ...Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'), loaded),
      ...Array.from(document.images, (image) => { image.loading = 'eager'; return loaded(image) }),
    ]).then(async () => {
      await document.fonts.ready
      const failed = [...document.fonts].filter((f) => f.status === 'error')
      if (failed.length) throw new Error(`Unable to load export fonts: ${failed.map((f) => f.family).join(', ')}`)
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve())))
    })
    const interruption = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Export resources did not finish loading.')), options.timeoutMs ?? 30000)
      rejectOnAbort = () => reject(signal?.reason)
      signal?.addEventListener('abort', rejectOnAbort, { once: true })
    })
    await Promise.race([ready, interruption])
    signal?.throwIfAborted()
    return {
      document, frame, target: clone, dispose,
      print() { if (disposed) throw new Error('The prepared export has been disposed.'); window.focus(); window.print() },
    }
  } catch (error) { dispose(); throw error }
  finally {
    if (timer) clearTimeout(timer)
    if (rejectOnAbort) signal?.removeEventListener('abort', rejectOnAbort)
  }
}

export const prepareDocument = (options: PreparePrintOptions): Promise<PreparedPrint> => prepareFrame(options)
export const preparePrint = (options: PreparePrintOptions): Promise<PreparedPrint> =>
  prepareFrame(options, (document, clone) => ({
    css: `${printCss}\n${options.orientation ? `@page{size:${options.orientation}}` : ''}`,
    content: frameHelpers(document, clone),
  }))

export async function print(options: PreparePrintOptions): Promise<void> {
  const prepared = await preparePrint(options)
  prepared.frame.contentWindow?.addEventListener('afterprint', prepared.dispose, { once: true })
  try { prepared.print() } catch (error) { prepared.dispose(); throw error }
}
