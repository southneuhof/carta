import { describe, expect, it } from 'vitest'
import { createApp, defineComponent, h } from 'vue'
import { DrawingCanvas, mediaRenderers } from '@southneuhof/loom/inputs/media'
import { createRendererRegistries, createRendererRegistry, useRendererRegistries } from '../registry'
import { FrameworkPlugin } from '../../adapters/plugin'
import TextInput from '../../components/inputs/TextInput.vue'

const Chip = defineComponent({ name: 'Chip', setup: () => () => h('span') })
const ProjectChip = defineComponent({ name: 'ProjectChip', setup: () => () => h('em') })

declare module '../displayContracts' {
  interface DisplayRendererComponents {
    chip: typeof Chip
  }
}

function mountWithRenderers(renderers: Parameters<typeof createRendererRegistries>[0]) {
  let registries: ReturnType<typeof useRendererRegistries> | undefined
  const app = createApp(
    defineComponent({
      setup() {
        registries = useRendererRegistries()
        return () => h('div')
      },
    }),
  )
  app.use(FrameworkPlugin, { renderers })
  app.mount(document.createElement('div'))
  return { app, registries: registries! }
}

describe('renderer registry', () => {
  it('resolves, overrides, and isolates registered renderers per surface', () => {
    const registries = createRendererRegistries({ display: { chip: Chip }, form: { text: ProjectChip } })

    expect(registries.display.get('chip')).toBe(Chip)
    expect(registries.display.has('chip')).toBe(true)
    expect(registries.display.keys()).toEqual(['chip'])
    expect(registries.form.keys()).toEqual(['text'])
    expect(registries.display.has('text')).toBe(false)
    expect(registries.form.has('chip')).toBe(false)

    registries.display.register('chip', ProjectChip)
    expect(registries.display.get('chip')).toBe(ProjectChip)
  })

  it('reports missing renderer keys with registered alternatives', () => {
    const populated = createRendererRegistry('form', { text: Chip })
    const empty = createRendererRegistry('display')

    expect(() => populated.require('date')).toThrow('No form renderer registered for "date". Registered: text.')
    expect(() => empty.require('unknown')).toThrow(
      '[loom][RENDERER_NOT_REGISTERED] No display renderer registered for "unknown". Registered: none.',
    )
  })

  it('isolates registries between apps', () => {
    const first = mountWithRenderers({ display: { chip: Chip }, form: mediaRenderers })
    const second = mountWithRenderers({ display: { chip: ProjectChip } })

    expect(first.registries.display.get('chip')).toBe(Chip)
    expect(second.registries.display.get('chip')).toBe(ProjectChip)
    expect(first.registries.form.get('text')).toBe(TextInput)
    expect(first.registries.form.get('canvas')).toBe(DrawingCanvas)
    expect(first.registries.form.has('chip')).toBe(false)
    expect(second.registries.form.has('canvas')).toBe(false)

    first.registries.display.register('extra', Chip)
    expect(second.registries.display.has('extra')).toBe(false)

    first.app.unmount()
    second.app.unmount()
  })
})
