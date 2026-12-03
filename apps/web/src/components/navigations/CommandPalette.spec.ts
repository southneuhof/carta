import { defineComponent, nextTick } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  resolve: vi.fn((to: { name: string }) => ({ path: `/${to.name}` })),
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: mocks.push, resolve: mocks.resolve }) }))
vi.mock('@/framework/adapters/bundle', () => ({ allowsPermission: () => true }))

import CommandPalette from './CommandPalette.vue'

const IconStub = defineComponent({ name: 'Icon', template: '<span aria-hidden="true" />' })

let wrapper: VueWrapper<InstanceType<typeof CommandPalette>>

beforeEach(() => mocks.push.mockReset())
afterEach(() => wrapper?.unmount())

function mountPalette() {
  wrapper = mount(CommandPalette, {
    attachTo: document.body,
    global: {
      stubs: {
        Teleport: true,
        Icon: IconStub,
      },
    },
  })
  return wrapper
}

describe('CommandPalette', () => {
  it('selects a route with the keyboard and closes the palette', async () => {
    const view = mountPalette()

    await view.get('[data-command-palette-trigger]').trigger('click')
    await view.get('[data-command-palette-input]').trigger('keydown', { key: 'ArrowDown' })
    await view.get('[data-command-palette-input]').trigger('keydown', { key: 'Enter' })

    expect(mocks.push).toHaveBeenCalledExactlyOnceWith({ name: 'settings-users' })
    await vi.waitFor(() => expect(view.find('[data-command-palette-input]').exists()).toBe(false))
  })

  it('opens from Control+K', async () => {
    const view = mountPalette()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
    await nextTick()

    expect(view.find('[data-command-palette-input]').exists()).toBe(true)
  })
})
