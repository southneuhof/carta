type CatalogVisit = {
  component: string
  scrollTop: number
  width: number
  height: number
}

const catalogPath = '/components/'
const cardSelector = 'a[data-docs-component-card]'

function isVisibleWithin(element: HTMLElement, frame: DOMRect) {
  const bounds = element.getBoundingClientRect()
  return bounds.right > frame.left && bounds.left < frame.right
    && bounds.bottom > frame.top && bounds.top < frame.bottom
}

export function setupPageMotion(content: HTMLElement, scrollPositions: ReadonlyMap<string, number>) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const shared = new WeakMap<AbortSignal, () => void>()

  document.addEventListener('astro:before-preparation', event => {
    const load = event.loader
    event.loader = async () => {
      await load()
      if (event.defaultPrevented || event.signal.aborted) return

      const leavingCatalog = event.from.pathname === catalogPath && event.navigationType !== 'traverse'
      if (leavingCatalog && history.state?.docsCatalogVisit) {
        history.replaceState({ ...history.state, docsCatalogVisit: null }, '')
      }
      if (!document.startViewTransition || reducedMotion.matches || event.from.pathname === event.to.pathname) return
      const returning = event.navigationType === 'traverse' && event.direction === 'back' && event.to.pathname === catalogPath
      if (!leavingCatalog && !returning) return

      const frame = content.getBoundingClientRect()
      const source = event.sourceElement?.closest<HTMLAnchorElement>(cardSelector)
      const component = source?.dataset.docsComponentCard
      let outgoing: HTMLElement | undefined | null
      let incoming: HTMLElement | undefined | null

      if (leavingCatalog && source && component && event.to.pathname === source.pathname && !event.to.hash
          && content.contains(source) && isVisibleWithin(source, frame)) {
        outgoing = source
        incoming = event.newDocument.querySelector<HTMLElement>('.docs-main .docs-hero')
        if (incoming) {
          const docsCatalogVisit: CatalogVisit = { component, scrollTop: content.scrollTop, width: frame.width, height: frame.height }
          history.replaceState({ ...history.state, docsCatalogVisit }, '')
        }
      } else if (returning) {
        const visit: CatalogVisit | undefined = history.state?.docsCatalogVisit
        const hero = content.querySelector<HTMLElement>('.docs-hero')
        if (visit && hero && event.from.pathname === `${catalogPath}${visit.component}/`
            && visit.width === frame.width && visit.height === frame.height
            && visit.scrollTop === scrollPositions.get(event.to.href) && isVisibleWithin(hero, frame)) {
          outgoing = hero
          incoming = event.newDocument.querySelector<HTMLElement>(
            `${cardSelector}[data-docs-component-card="${CSS.escape(visit.component)}"]`,
          )
        }
      }

      if (!outgoing || !incoming) return
      const elements = [outgoing, incoming]
      content.dataset.docsCatalogMotion = ''
      for (const element of elements) element.dataset.docsSharedPage = ''
      const clear = () => {
        if (!shared.delete(event.signal)) return
        delete content.dataset.docsCatalogMotion
        for (const element of elements) delete element.dataset.docsSharedPage
      }
      shared.set(event.signal, clear)
      event.signal.addEventListener('abort', clear, { once: true })
    }
  })

  document.addEventListener('astro:before-swap', event => {
    const clear = () => shared.get(event.signal)?.()
    void event.viewTransition.ready.then(clear, clear)
    if (reducedMotion.matches || event.from.pathname === event.to.pathname) {
      event.viewTransition.skipTransition()
    }
  })
}
