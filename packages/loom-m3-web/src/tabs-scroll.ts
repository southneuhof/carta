const installed = new WeakSet<Document>()

export function installTabsScroll(root = document) {
  if (installed.has(root)) return
  installed.add(root)

  const { Element } = root.defaultView ?? window
  root.addEventListener('focusin', event => {
    if (!(event.target instanceof Element)) return
    const tab = event.target.closest('[role="tab"]')
    if (tab?.closest('[role="tablist"]')?.matches('[data-slot="tabs-list"][data-scrollable]')) {
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  })
}
