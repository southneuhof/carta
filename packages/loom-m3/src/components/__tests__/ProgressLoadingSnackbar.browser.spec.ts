import { CircularProgress, LinearProgress, LoadingIndicator, Snackbar } from '@southneuhof/loom-m3'
import { expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { h, ref } from 'vue'
import { mount } from './mount'

it('exposes a named loading indicator and applies the contained surface only when requested', async () => {
  mount(() => h('div', { class: 'flex items-center gap-3 p-6' }, [
    h(LoadingIndicator, { size: 'sm', label: 'Loading preview' }),
    h(LoadingIndicator, { size: 'lg', contained: true, label: 'Loading report' }),
  ]))

  const plain = page.getByRole('progressbar', { name: 'Loading preview' })
  const contained = page.getByRole('progressbar', { name: 'Loading report' })
  await expect.element(plain).toHaveStyle({ width: '36px', backgroundColor: 'rgba(0, 0, 0, 0)' })
  await expect.element(contained).toHaveAttribute('data-contained', 'true')
  await expect.element(contained).toHaveStyle({ width: '64px', height: '64px' })
  await expect.element(contained).not.toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0)' })
  await expect.element(contained).not.toHaveAttribute('aria-valuenow')
})

it('sets linear progress geometry, draws a wave, and preserves indeterminate semantics', async () => {
  mount(() => h('div', { class: 'grid w-[200px] gap-4' }, [
    h(LinearProgress, { modelValue: 1, max: 4, ariaLabel: 'Transferring' }),
    h(LinearProgress, { modelValue: 60, wavy: true, ariaLabel: 'Processing' }),
    h(LinearProgress, { ariaLabel: 'Waiting' }),
  ]))

  const determinate = page.getByRole('progressbar', { name: 'Transferring' })
  const indicator = determinate.locator('[data-slot="linear-progress-indicator"]')
  const track = determinate.locator('[data-slot="linear-progress-track"]')
  const stop = determinate.locator('[data-slot="linear-progress-stop"]')
  await expect.element(determinate).toHaveAttribute('aria-valuenow', '1')
  await expect.element(indicator).toHaveStyle({ height: '4px' })
  expect(indicator.element().getBoundingClientRect().width).toBe(50)
  await expect.element(stop).toHaveStyle({ width: '4px', height: '4px' })
  expect(track.element().getBoundingClientRect().left - indicator.element().getBoundingClientRect().right).toBe(4)
  expect(stop.element().getBoundingClientRect().right).toBe(determinate.element().getBoundingClientRect().right)

  const wavy = page.getByRole('progressbar', { name: 'Processing' })
  await expect.element(wavy).toHaveStyle({ height: '10px' })
  await expect.element(wavy.locator('[data-slot="linear-progress-wave"] path')).toBeInTheDocument()

  const indeterminate = page.getByRole('progressbar', { name: 'Waiting' })
  await expect.element(indeterminate).toHaveAttribute('data-state', 'indeterminate')
  await expect.element(indeterminate).not.toHaveAttribute('aria-valuenow')
  await expect.element(indeterminate.locator('[data-slot="linear-progress-stop"]')).not.toBeInTheDocument()
  await expect.element(indeterminate.locator('[data-slot="linear-progress-indicator"]')).not.toHaveStyle({ animationName: 'none' })
})

it('scales the circular progress arc to the maximum and spins without a value', async () => {
  mount(() => h('div', [
    h(CircularProgress, { modelValue: 2, max: 8, size: 64, strokeWidth: 6, ariaLabel: 'Syncing' }),
    h(CircularProgress, { ariaLabel: 'Preparing' }),
  ]))

  const determinate = page.getByRole('progressbar', { name: 'Syncing' })
  const arc = determinate.locator('[data-slot="circular-progress-indicator"]')
  await expect.element(determinate).toHaveStyle({ width: '64px', height: '64px' })
  await expect.element(determinate).toHaveAttribute('aria-valuemax', '8')
  await expect.element(determinate).toHaveAttribute('aria-valuenow', '2')
  await expect.element(arc).toHaveStyle({ strokeDashoffset: '75px', strokeWidth: '6px' })

  const indeterminate = page.getByRole('progressbar', { name: 'Preparing' })
  await expect.element(indeterminate).not.toHaveAttribute('aria-valuenow')
  await expect.element(indeterminate.locator('[data-slot="circular-progress-indicator"]')).not.toHaveStyle({ animationName: 'none' })
})

it('dismisses the snackbar on action, close, or expiration', async () => {
  const open = ref(false)
  const duration = ref(0)
  const action = vi.fn()
  const close = vi.fn()
  mount(() => h('div', [
    h('button', { onClick: () => { duration.value = 0; open.value = true } }, 'Show persistent notice'),
    h('button', { onClick: () => { duration.value = 800; open.value = true } }, 'Show timed notice'),
    h(Snackbar, {
      open: open.value,
      'onUpdate:open': value => { open.value = value },
      message: 'Draft archived',
      actionLabel: 'Undo',
      closable: true,
      duration: duration.value,
      onAction: action,
      onClose: close,
    }),
  ]))

  const persistent = page.getByRole('button', { name: 'Show persistent notice' })
  const status = page.getByRole('status')
  await persistent.click()
  await expect.element(status).toHaveTextContent('Draft archived')
  await expect.element(status).toHaveAttribute('aria-live', 'polite')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect.element(status).not.toBeInTheDocument()
  expect(action).toHaveBeenCalledTimes(1)

  await persistent.click()
  await page.getByRole('button', { name: 'Dismiss notification' }).click()
  await expect.element(status).not.toBeInTheDocument()
  expect(close).toHaveBeenCalledTimes(1)

  await page.getByRole('button', { name: 'Show timed notice' }).click()
  await expect.element(status).toBeVisible()
  await expect.element(status).not.toBeInTheDocument()
})
