import { expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { h, ref } from 'vue'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../accordion'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../tabs'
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

it('brings an offscreen tab into view when the keyboard moves focus to it', async () => {
  const labels = ['All files', 'Recently opened files', 'Shared with me', 'Archived documents']
  mount(() => h('div', { class: 'w-48' }, h(Tabs, { defaultValue: 0, activationMode: 'manual' }, () => [
    h(TabsList, { scrollable: true }, () => labels.map((label, value) => h(TabsTrigger, { value }, () => label))),
    ...labels.map((label, value) => h(TabsContent, { value }, () => label)),
  ])))

  const list = page.getByRole('tablist')
  const all = page.getByRole('tab', { name: 'All files' })
  const archived = page.getByRole('tab', { name: 'Archived documents' })
  const right = list.element().getBoundingClientRect().right
  expect(archived.element().getBoundingClientRect().left).toBeGreaterThan(right)
  await userEvent.tab()
  await expect.element(all).toHaveFocus()
  await userEvent.keyboard('{End}')
  await expect.element(archived).toHaveFocus()
  await expect.poll(() => archived.element().getBoundingClientRect().right).toBeLessThanOrEqual(right)
  await expect.element(all).toHaveAttribute('aria-selected', 'true')
  await userEvent.keyboard('{Enter}')
  await expect.element(page.getByRole('tabpanel', { name: 'Archived documents' })).toBeVisible()
})

it('expands one accordion item at a time and rotates the chevron until collapse', async () => {
  mount(() => h(Accordion, { defaultValue: 'downloads' }, () => [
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
  await expect.element(downloads).toHaveAttribute('aria-expanded', 'true')
  await downloads.click()
  await expect.element(downloads).toHaveAttribute('aria-expanded', 'false')
  await expect.element(page.getByRole('region', { name: 'Downloads' })).not.toBeInTheDocument()
  await expect.element(chevron).toHaveStyle({ rotate: 'none' })

  await downloads.click()
  const downloadsContent = page.getByRole('region', { name: 'Downloads' })
  await expect.element(downloadsContent).toBeVisible()
  const heading = downloads.locator('[data-slot="accordion-trigger-label"]').element()
  const body = document.createRange()
  body.selectNodeContents(downloadsContent.element())
  expect(body.getBoundingClientRect().left).toBeCloseTo(heading.getBoundingClientRect().left)
  const openItem = downloads.element().closest('[data-slot="accordion-item"]')
  const nextItem = privacy.element().closest('[data-slot="accordion-item"]')
  if (!openItem || !nextItem) throw new Error('Accordion items are missing')
  expect(nextItem.getBoundingClientRect().top).toBeGreaterThan(openItem.getBoundingClientRect().bottom)

  const outgoing = downloadsContent.element()
  await expect.poll(() => outgoing.getBoundingClientRect().height).toBeCloseTo(outgoing.scrollHeight)
  const openHeight = outgoing.getBoundingClientRect().height

  await privacy.click()
  const privacyContent = page.getByRole('region', { name: 'Privacy' })
  await expect.element(privacyContent).toBeVisible()
  const incoming = privacyContent.element()
  await expect.poll(() => {
    const closingHeight = outgoing.getBoundingClientRect().height
    const openingHeight = incoming.getBoundingClientRect().height
    return closingHeight > 1 && closingHeight < openHeight - 1
      && openingHeight > 1 && openingHeight < incoming.scrollHeight - 1
  }, { interval: 16 }).toBe(true)
  await expect.element(downloads).toHaveAttribute('aria-expanded', 'false')
  await expect.element(chevron).toHaveStyle({ rotate: '180deg' })

  await privacy.click()
  await expect.element(privacy).toHaveAttribute('aria-expanded', 'false')
  await expect.element(page.getByRole('region', { name: 'Privacy' })).not.toBeInTheDocument()
  await expect.element(chevron).toHaveStyle({ rotate: 'none' })
})

it('keeps numeric and string tab values distinct in a vertical manual tablist', async () => {
  const selected = ref<string | number>(1)
  mount(() => h(Tabs, {
    variant: 'secondary',
    orientation: 'vertical',
    activationMode: 'manual',
    modelValue: selected.value,
    'onUpdate:modelValue': value => {
      if (value !== undefined) selected.value = value
    },
  }, ({ modelValue }: { modelValue?: string | number }) => [
    h(TabsList, { loop: false, as: 'section' }, () => [
      h(TabsTrigger, { value: 1, class: 'data-[state=active]:rounded-lg' }, () => 'Number'),
      h(TabsTrigger, { value: '1', asChild: true }, () => h('button', 'String')),
    ]),
    h(TabsContent, { value: 1 }, () => 'Number panel'),
    h(TabsContent, { value: '1', forceMount: true, as: 'section' }, () => 'String panel'),
    h('output', { 'aria-label': 'Selected value' }, typeof modelValue),
  ]))

  const list = page.getByRole('tablist')
  const number = list.getByRole('tab', { name: 'Number' })
  const string = list.getByRole('tab', { name: 'String' })
  const indicator = list.locator('[data-slot="tabs-indicator"]')
  await expect.element(list).toHaveAttribute('aria-orientation', 'vertical')
  await expect.element(indicator).toHaveStyle({ width: '2px' })
  await expect.element(number).toHaveStyle({ borderRadius: '8px' })
  await expect.element(page.getByRole('tabpanel', { name: 'String' })).toBeVisible()

  await userEvent.tab()
  await expect.element(number).toHaveFocus()
  await userEvent.keyboard('{ArrowDown}')
  await expect.element(string).toHaveFocus()
  await expect.element(number).toHaveAttribute('aria-selected', 'true')
  await userEvent.keyboard('{ArrowDown}')
  await expect.element(string).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await expect.element(string).toHaveAttribute('aria-selected', 'true')
  await expect.element(number).toHaveStyle({ borderRadius: '0px' })
  await expect.element(page.getByRole('status', { name: 'Selected value' })).toHaveTextContent('string')
  expect(selected.value).toBe('1')
})

it('keeps multiple accordion sections open and skips disabled triggers on arrow navigation', async () => {
  const selected = ref(['downloads'])
  mount(() => h(Accordion, {
    type: 'multiple',
    modelValue: selected.value,
    'onUpdate:modelValue': value => {
      if (Array.isArray(value)) selected.value = value
    },
  }, () => [
    h(AccordionItem, { value: 'downloads' }, ({ open }: { open: boolean }) => [
      h(AccordionTrigger, () => 'Downloads'),
      h(AccordionContent, () => open ? 'Download files' : ''),
    ]),
    h(AccordionItem, { value: 'activity', disabled: true }, () => [
      h(AccordionTrigger, () => 'Activity'),
      h(AccordionContent, () => 'Activity details'),
    ]),
    h(AccordionItem, { value: 'privacy' }, () => [
      h(AccordionTrigger, { as: 'span' }, () => 'Privacy'),
      h(AccordionContent, { asChild: true }, () => h('section', 'Privacy details')),
    ]),
  ]))

  const downloads = page.getByRole('button', { name: 'Downloads' })
  const activity = page.getByRole('button', { name: 'Activity' })
  const privacy = page.getByRole('button', { name: 'Privacy' })
  await expect.element(activity).toBeDisabled()
  await expect.element(page.getByRole('region', { name: 'Downloads' })).toHaveTextContent('Download files')
  await userEvent.tab()
  await expect.element(downloads).toHaveFocus()
  await userEvent.keyboard('{ArrowDown}')
  await expect.element(privacy).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await expect.element(page.getByRole('region', { name: 'Privacy' })).toHaveTextContent('Privacy details')
  await expect.element(downloads).toHaveAttribute('aria-expanded', 'true')
  expect(selected.value).toEqual(['downloads', 'privacy'])

  await userEvent.keyboard('{Home}')
  await expect.element(downloads).toHaveFocus()
  await userEvent.keyboard(' ')
  await expect.element(downloads).toHaveAttribute('aria-expanded', 'false')
  await expect.element(privacy).toHaveAttribute('aria-expanded', 'true')
  expect(selected.value).toEqual(['privacy'])
})

it('keeps a closed accordion section available to Chromium find in page', async () => {
  const found = ref(0)
  mount(() => h(Accordion, { unmountOnHide: false }, () =>
    h(AccordionItem, { value: 'retention' }, () => [
      h(AccordionTrigger, () => 'Retention'),
      h(AccordionContent, { onContentFound: () => { found.value += 1 } }, () => 'Files are retained for two years.'),
    ]),
  ))

  const trigger = page.getByRole('button', { name: 'Retention' })
  const panel = page.getByText('Files are retained for two years.')
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect.element(panel).toHaveAttribute('hidden', 'until-found')
  expect(getComputedStyle(panel.element()).display).toBe('block')
  expect(getComputedStyle(panel.element()).contentVisibility).toBe('hidden')
  panel.element().dispatchEvent(new Event('beforematch', { bubbles: true }))
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect.element(panel).toBeVisible()
  expect(found.value).toBe(1)
})

it('keeps a non-collapsible section open while other triggers can still replace it', async () => {
  const disabled = ref(false)
  mount(() => h('div', [
    h(Accordion, { defaultValue: 'details', collapsible: false, disabled: disabled.value }, () => [
      h(AccordionItem, { value: 'details' }, () => [
        h(AccordionTrigger, () => 'Details'),
        h(AccordionContent, () => 'Record details.'),
      ]),
      h(AccordionItem, { value: 'history' }, () => [
        h(AccordionTrigger, () => 'History'),
        h(AccordionContent, () => 'Prior changes.'),
      ]),
    ]),
    h('button', { onClick: () => { disabled.value = true } }, 'Disable disclosures'),
  ]))

  const details = page.getByRole('button', { name: 'Details' })
  const history = page.getByRole('button', { name: 'History' })
  await expect.element(details).toHaveAttribute('aria-disabled', 'true')
  await expect.element(details).toHaveStyle({ opacity: '1' })
  await userEvent.tab()
  await expect.element(details).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await expect.element(details).toHaveAttribute('aria-expanded', 'true')
  await userEvent.keyboard('{ArrowDown}')
  await expect.element(history).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await expect.element(details).toHaveAttribute('aria-expanded', 'false')
  await expect.element(history).toHaveAttribute('aria-expanded', 'true')

  await page.getByRole('button', { name: 'Disable disclosures' }).click()
  await expect.element(history).toHaveAttribute('disabled')
  await expect.element(history).toHaveStyle({ opacity: '0.38' })
})
