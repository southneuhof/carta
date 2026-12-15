import { test, expect } from '@playwright/test'
import { fillDateField, selectLookupOption, waitForFormField } from './form-controls'

function lookup(field: string, value = 'Choose option') {
  return `<div class="is-form-field">
    <label for="field-${field}">${field}</label>
    <button data-slot="lookup-trigger" data-field="${field}">${value}</button>
  </div>`
}

test('control helpers act on the target form field', async ({ page }) => {
  await page.setContent(`
    <section><h1>Previous Page</h1>${lookup('assignee', 'Previous value')}</section>
    <section hidden id="target">
      <h1>Target Form</h1>
      ${lookup('assignee')}${lookup('reviewer')}
      <div class="is-form-field">
        <label for="field-due">Due</label>
        <input class="dp__input" readonly />
      </div>
    </section>
    <dialog role="dialog">
      <table><tr><td>Option one</td></tr><tr><td>Option two</td></tr></table>
      <button>Simpan</button>
    </dialog>
    <div class="dp__menu" hidden><button class="dp__cell_inner">20</button></div>
    <script>
      const dialog = document.querySelector('dialog')
      let trigger, picked
      for (const button of document.querySelectorAll('[data-field]')) {
        button.onclick = () => {
          trigger = button
          picked = ''
          dialog.showModal()
        }
      }
      for (const row of dialog.querySelectorAll('tr')) row.onclick = () => picked = row.textContent
      dialog.querySelector('button').onclick = () => {
        trigger.textContent = picked
        dialog.close()
      }
      const date = document.querySelector('input')
      const menu = document.querySelector('.dp__menu')
      date.onclick = () => menu.hidden = false
      menu.querySelector('button').onclick = () => {
        date.value = '2026-02-20'
        menu.hidden = true
      }
    </script>
  `)
  const previous = page.locator('section').first().getByRole('button')
  const target = page.locator('#target')
  const reviewer = target.locator('[data-field="reviewer"]')
  const assignee = target.locator('[data-field="assignee"]')
  const dialog = page.locator('dialog')

  await expect(previous).toBeVisible()
  await expect(waitForFormField(page, 'Target Form', 'assignee', { timeout: 2_000 })).rejects.toThrow()
  await target.evaluate((section) => section.removeAttribute('hidden'))
  await selectLookupOption(page, 'Target Form', 'reviewer', 'Option two')
  await expect(reviewer).toHaveText('Option two')
  await expect(assignee).toHaveText('Choose option')
  await expect(dialog).toBeHidden()

  await selectLookupOption(page, 'Target Form', 'assignee', 'Option one')
  await expect(assignee).toHaveText('Option one')
  await expect(dialog).toBeHidden()
  await fillDateField(page, 'Target Form', 'due', '2026-02-20')
  await expect(target.getByRole('textbox')).toHaveValue('2026-02-20')

  await expect(selectLookupOption(page, 'Target Form', 'reviewer', 'Option nine', { timeout: 2_500 })).rejects.toThrow()
  await expect(dialog).toBeHidden()
  await expect(reviewer).toHaveText('Option two')
  await expect(assignee).toHaveText('Option one')
  await expect(previous).toHaveText('Previous value')
  await expect(selectLookupOption(page, 'Target Form', 'owner', 'Option one', { timeout: 2_000 })).rejects.toThrow()
})
