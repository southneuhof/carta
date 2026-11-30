import type { UiDialogElement } from '@ui-sdk/web/dialog'

document.addEventListener('click', event => {
  if (event.defaultPrevented || !(event.target instanceof Element)) return
  const button = event.target.closest('button[data-slot="navigation-rail-toggle"], button[aria-expanded][aria-controls]')
  if (!(button instanceof HTMLButtonElement) || button.matches(':disabled, [aria-disabled="true"]')) return
  const controls = button.getAttribute('aria-controls')
  const rail = controls ? document.getElementById(controls) : button.closest('nav')
  if (rail?.dataset.slot !== 'navigation-rail') return
  const dialogId = rail.dataset.railDialog
  if (dialogId) {
    const dialog = document.querySelector<UiDialogElement>(`#${CSS.escape(dialogId)}`)
    dialog?.api.close()
    return
  }
  const expanded = !rail.matches('[data-expanded]:not([data-expanded="false"])')
  rail.toggleAttribute('data-expanded', expanded)
  for (const trigger of document.querySelectorAll('button[data-slot="navigation-rail-toggle"], button[aria-expanded][aria-controls]')) {
    if (trigger.getAttribute('aria-controls') === rail.id || (!trigger.hasAttribute('aria-controls') && trigger.closest('nav') === rail)) {
      trigger.setAttribute('aria-expanded', String(expanded))
    }
  }
})
