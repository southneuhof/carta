import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h } from 'vue'
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger, Tabs, TabsContent, TabsList, TabsTrigger,
} from '@southneuhof/loom-m3'
import { mount } from './mount'

it('switches tabs by click and ArrowRight and moves the indicator under the selected tab', async () => {
  const labels = ['All', 'Recent files', 'Shared with me']
  mount(() => h(Tabs, { defaultValue: 0 }, () => [
    h(TabsList, () => labels.map((label, value) => h(TabsTrigger, { value }, () => label))),
    ...labels.map((label, value) => h(TabsContent, { value }, () => `${label} panel`)),
  ]))

  const indicator = page.getByRole('tablist').locator('[data-slot="tabs-indicator"]')
  const all = page.getByRole('tab', { name: 'All' })
  const recent = page.getByRole('tab', { name: 'Recent files' })
  const shared = page.getByRole('tab', { name: 'Shared with me' })

  await expect.element(all).toHaveAttribute('aria-selected', 'true')
  await expect.element(indicator).toHaveStyle({ height: '3px' })
  const start = indicator.element().getBoundingClientRect().left

  await recent.click()
  await expect.element(page.getByRole('tabpanel', { name: 'Recent files' })).toHaveTextContent('Recent files panel')
  await expect.element(all).toHaveAttribute('aria-selected', 'false')
  await expect.poll(() => {
    const active = recent.element().getBoundingClientRect()
    const current = indicator.element().getBoundingClientRect()
    return [Math.round(current.left), Math.round(current.width)]
  }).toEqual([
    Math.round(recent.element().getBoundingClientRect().left),
    Math.round(recent.element().getBoundingClientRect().width),
  ])
  expect(indicator.element().getBoundingClientRect().left).toBeGreaterThan(start)

  await userEvent.keyboard('{ArrowRight}')
  await expect.element(shared).toHaveFocus()
  await expect.element(shared).toHaveAttribute('aria-selected', 'true')
  await expect.element(page.getByRole('tabpanel', { name: 'Shared with me' })).toBeVisible()
})

it('expands one accordion item at a time and rotates the chevron until collapse', async () => {
  mount(() => h(Accordion, () => [
    h(AccordionItem, { value: 'downloads' }, () => [
      h(AccordionTrigger, () => 'Downloads'),
      h(AccordionContent, () => 'Files remain on this device.'),
    ]),
    h(AccordionItem, { value: 'privacy' }, () => [
      h(AccordionTrigger, () => 'Privacy'),
      h(AccordionContent, () => 'Control who can see your activity.'),
    ]),
  ]))

  const downloads = page.getByRole('button', { name: 'Downloads' })
  const privacy = page.getByRole('button', { name: 'Privacy' })
  const chevron = privacy.locator('[data-slot="accordion-trigger-icon"]')
  await expect.element(downloads).toHaveAttribute('aria-expanded', 'false')
  await expect.element(chevron).toHaveStyle({ rotate: 'none' })

  await downloads.click()
  await expect.element(page.getByRole('region', { name: 'Downloads' })).toBeVisible()

  await privacy.click()
  await expect.element(page.getByRole('region', { name: 'Privacy' })).toBeVisible()
  await expect.element(downloads).toHaveAttribute('aria-expanded', 'false')
  await expect.element(chevron).toHaveStyle({ rotate: '180deg' })

  await privacy.click()
  await expect.element(privacy).toHaveAttribute('aria-expanded', 'false')
  await expect.element(page.getByRole('region', { name: 'Privacy' })).not.toBeInTheDocument()
  await expect.element(chevron).toHaveStyle({ rotate: 'none' })
})
