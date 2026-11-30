document.addEventListener('click', event => {
  if (event.defaultPrevented || !(event.target instanceof Element)) return
  const button = event.target.closest('button[data-toggle]:is([data-slot="button"], [data-slot="icon-button"])')
  if (!(button instanceof HTMLButtonElement) || button.matches(':disabled, [aria-disabled="true"]')) return
  const selected = String(button.getAttribute('aria-pressed') !== 'true')
  button.setAttribute('aria-pressed', selected)
  button.dataset.selected = selected
})
