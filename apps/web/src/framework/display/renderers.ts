import { defineComponent, h, type PropType } from 'vue'
import { FileComponent, ImagePreviewMulti, StatusChip, type AssetValue } from '@southneuhof/loom'
import type { DisplayRendererRegistriesInput } from '@southneuhof/loom/renderers'

type ChipColor = 'primary' | 'secondary' | 'tertiary' | 'warning' | 'error' | 'info' | 'success' | 'neutral'
type ChipOption = { color?: ChipColor; label?: string; variant?: InstanceType<typeof StatusChip>['$props']['variant'] }

const toList = (value: unknown) => (value == null ? [] : Array.isArray(value) ? value : [value])

const chipRenderer = defineComponent({
  name: 'AppDisplayChipRenderer',
  props: {
    value: { type: null, default: undefined },
    options: { type: Object as PropType<Record<string, ChipOption>>, default: () => ({}) },
  },
  setup: (props) => () => {
    const option = props.options[String(props.value)]
    return h(StatusChip, { color: option?.color ?? null, variant: option?.variant }, () => option?.label ?? String(props.value ?? '-'))
  },
})

const imageRenderer = defineComponent({
  name: 'AppDisplayImageRenderer',
  props: { value: { type: null, default: undefined } },
  setup: (props) => () => {
    const assets = toList(props.value) as AssetValue[]
    return assets.length ? h(ImagePreviewMulti, { assets, disableControls: true }) : h('span', '-')
  },
})

const fileRenderer = defineComponent({
  name: 'AppDisplayFileRenderer',
  props: { value: { type: null, default: undefined } },
  setup: (props) => () => {
    const files = toList(props.value) as AssetValue[]
    return files.length
      ? h(
          'div',
          { class: 'flex flex-col gap-1' },
          files.map((asset, key) => h(FileComponent, { key, asset, style: 'link' }))
        )
      : h('span', '-')
  },
})

const arrayRenderer = defineComponent({
  name: 'AppDisplayArrayRenderer',
  props: { value: { type: null, default: undefined } },
  setup: (props) => () =>
    h(
      'ul',
      { class: 'list-disc ps-5' },
      toList(props.value)
        .filter(Boolean)
        .map((item) => h('li', typeof item === 'object' ? (JSON.stringify(item) ?? String(item)) : String(item)))
    ),
})

declare module '@southneuhof/loom/renderers' {
  interface DisplayRendererComponents {
    chip: typeof chipRenderer
    image: typeof imageRenderer
    file: typeof fileRenderer
    'array-clauses': typeof arrayRenderer
  }
}

export const appDisplayRenderers = {
  chip: chipRenderer,
  image: imageRenderer,
  file: fileRenderer,
  'array-clauses': arrayRenderer,
} satisfies DisplayRendererRegistriesInput
