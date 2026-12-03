const status = document.getElementById('copy-status')

if (navigator.clipboard?.writeText) {
  for (const button of document.querySelectorAll('[data-copy]')) {
    const code = document.getElementById(button.dataset.copy)
    button.hidden = false

    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent)
        button.textContent = 'Copied'
        button.setAttribute('aria-label', 'Copied starter command')
        status.classList.add('visually-hidden')
        status.textContent = 'Starter command copied.'
      } catch {
        status.textContent = 'Select the command and copy it manually.'
        status.classList.remove('visually-hidden')
      }
    })
  }
}
