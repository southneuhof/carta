import { expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { FrameworkPlugin, createFrameworkQueryClient } from '@southneuhof/loom'
import Fixture from './QueryOwnershipFixture.vue'
import { createRouteQueryAdapter } from '../adapters/query/routeQuery'

async function mountFixture() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/fixture', component: { render: () => null } }],
  })
  await router.push('/fixture?tab=summary')
  const queryClient = createFrameworkQueryClient({ retry: 0, staleTime: 0 })
  const adapters = { query: createRouteQueryAdapter(router) }
  const view = mount(Fixture, { global: { plugins: [router, [FrameworkPlugin, { adapters, queryClient }]] } })
  await flushPromises()
  async function nextPage(id: string, index = 0) {
    await view
      .get('#fixture-' + id)
      .findAll('[aria-label="Next page"]')
      [index].trigger('click')
    await flushPromises()
  }
  return { router, nextPage, view, query: () => router.currentRoute.value.query }
}

it('isolates resource pages and restores them with unrelated parameters on Back', async () => {
  const { router, nextPage, query } = await mountFixture()
  await nextPage('two-resources')
  const alpha = { tab: 'summary', 'alpha.page': '2', 'alpha.pageSize': '10' }
  expect(query()).toEqual(alpha)
  await nextPage('two-resources', 1)
  const both = { ...alpha, 'beta.page': '2', 'beta.pageSize': '10' }
  expect(query()).toEqual(both)
  await router.push('/fixture?tab=detail')
  expect(query()).toEqual({ tab: 'detail' })
  router.back()
  await flushPromises()
  expect(query()).toEqual(both)
})

it('isolates a second instance through its explicit namespace', async () => {
  const { nextPage, query } = await mountFixture()
  await nextPage('duplicate-resource', 1)
  expect(query()).toEqual({ tab: 'summary', 'archived.page': '2', 'archived.pageSize': '10' })
})

it('renders synchronous and asynchronous rows with the custom owner field', async () => {
  const { view } = await mountFixture()
  for (const selector of ['#fixture-offline', '#fixture-two-resources']) {
    const rows = view.get(selector).get('table').findAll('tbody tr')
    expect(rows).toHaveLength(2)
    expect(rows[0].text()).toContain('Pertama')
    expect(rows[0].text()).toContain('Budi')
  }
})

it('updates local pagination and the footer without writing to the URL', async () => {
  const { view, nextPage, query } = await mountFixture()
  await nextPage('local-query')
  expect(query()).toEqual({ tab: 'summary' })
  const table = view.get('#fixture-local-query')
  expect(table.text()).toContain('2 / 4')
  expect(table.findAll('tfoot td').map((cell) => cell.text())).toEqual(['Halaman', '2'])
})

it('shows the dependent field only after a change', async () => {
  const { view } = await mountFixture()
  const draft = view.get('#fixture-draft')
  expect(draft.findAll('input')).toHaveLength(1)
  await draft.get('input').setValue('lain')
  await flushPromises()
  expect(draft.findAll('input')).toHaveLength(2)
})
