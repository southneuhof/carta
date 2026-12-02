import { afterEach, expect, it, vi } from 'vitest'
import { defineProgress } from '../components/progress.js'
import { defineSearchBar } from '../components/search-bar.js'
import { defineTextField } from '../components/text-field.js'
import { defineSnackbar } from '../snackbar.js'

defineProgress()
defineSearchBar()
defineTextField()
defineSnackbar()

afterEach(() => {
  document.body.replaceChildren()
  vi.useRealTimers()
})

it('preserves a native editing value across attribute changes and restores the latest markup default on reset', async () => {
  document.body.innerHTML = '<form><loom-text-field label="Amount" suffix="kg" value="3" name="amount" max-length="10" show-counter></loom-text-field></form>'
  const form = document.querySelector('form')!
  const field = document.querySelector('loom-text-field')!
  const input = field.querySelector('input')!
  field.value = '15'
  field.label = 'Weight'
  expect(new FormData(form).get('amount')).toBe('15')
  field.setAttribute('value', '100')
  expect(input.value).toBe('100')
  field.value = '20'
  form.addEventListener('reset', event => event.preventDefault(), { once: true })
  form.reset()
  await Promise.resolve()
  expect(field.value).toBe('20')
  form.reset()
  expect(field.value).toBe('100')
  await expect.poll(() => field.querySelector('[data-slot="text-field-counter"]')?.textContent).toBe('3/10')
})

it('counts the snackbar duration from opening and cancels the timer while detached', () => {
  vi.useFakeTimers()
  document.body.innerHTML = '<loom-snackbar message="Saved" duration="50" open></loom-snackbar>'
  const snackbar = document.querySelector('loom-snackbar')!
  const transitions = vi.fn()
  snackbar.addEventListener('openchange', transitions)

  vi.advanceTimersByTime(25)
  snackbar.message = 'Still saved'
  vi.advanceTimersByTime(25)
  expect(snackbar.hidden).toBe(true)
  expect(transitions).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { open: false } }))

  snackbar.hidden = false
  snackbar.remove()
  vi.advanceTimersByTime(100)
  expect(snackbar.open).toBe(true)
  document.body.append(snackbar)
  vi.advanceTimersByTime(50)
  expect(snackbar.hidden).toBe(true)
  expect(snackbar.textContent).toBe('Still saved')
})

it('keeps projected node identity and dispatches one clear and one input after reconnect', () => {
  document.body.innerHTML = '<loom-search-bar value="library"><b slot="clear-icon">×</b><span slot="trailing">Books</span></loom-search-bar>'
  const bar = document.querySelector('loom-search-bar')!
  const icon = bar.querySelector('b')
  const clear = vi.fn()
  const input = vi.fn()
  bar.addEventListener('clear', clear)
  bar.addEventListener('input', input)

  bar.remove()
  document.body.append(bar)
  bar.querySelector('button')?.click()
  expect(bar.value).toBe('')
  expect(bar.querySelector('button')).toBeNull()
  expect(clear).toHaveBeenCalledTimes(1)
  expect(input).toHaveBeenCalledTimes(1)
  bar.value = 'parks'
  expect(bar.querySelector('button b')).toBe(icon)
  expect(bar.querySelector('[data-slot="search-bar-trailing"]')?.textContent).toBe('Books')
})

it('clamps progress for assistive technology and removes the determinate stop when its value is cleared', () => {
  document.body.innerHTML = '<loom-linear-progress value="100" max="80" wavy></loom-linear-progress>'
  const bar = document.querySelector('loom-linear-progress')!
  expect(bar.getAttribute('aria-valuenow')).toBe('80')
  expect(bar.querySelector('[data-slot="linear-progress-stop"]')).not.toBeNull()
  bar.value = null
  bar.wavy = false
  expect(bar.getAttribute('aria-valuenow')).toBeNull()
  expect(bar.querySelector('[data-slot="linear-progress-stop"]')).toBeNull()
  expect(bar.querySelector('[data-slot="linear-progress-wave"]')).toBeNull()
})
