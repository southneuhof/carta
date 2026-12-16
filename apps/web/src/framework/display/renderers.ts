import { defineComponent, h, type PropType, type VNode } from 'vue'
import { FileComponent, ImagePreviewMulti, StatusChip, type AssetValue } from '@southneuhof/loom'
import type { DisplayRendererRegistriesInput } from '@southneuhof/loom/renderers'

type ChipColor = 'primary' | 'secondary' | 'tertiary' | 'warning' | 'error' | 'info' | 'success' | 'neutral'
type ChipOption = {
  color?: ChipColor
  label?: string
  variant?: InstanceType<typeof StatusChip>['$props']['variant']
}

const chipRenderer = defineComponent({
  name: 'AppDisplayChipRenderer',
  props: {
    value: { type: null, default: undefined },
    options: { type: Object as PropType<Record<string, ChipOption>>, default: () => ({}) },
  },
  setup(props): () => VNode {
    return () => {
      const option = props.options[String(props.value)]
      return h(StatusChip, { color: option?.color ?? null, variant: option?.variant }, () => option?.label ?? String(props.value ?? '-'))
    }
  },
})

const imageRenderer = defineComponent({
  name: 'AppDisplayImageRenderer',
  props: { value: { type: null, default: undefined } },
  setup(props) {
    return () => {
      if (props.value == null || (Array.isArray(props.value) && props.value.length === 0)) return h('span', '-')
      const values = Array.isArray(props.value) ? props.value : [props.value]
      return h(ImagePreviewMulti, { assets: values as AssetValue[], disableControls: true })
    }
  },
})

const fileRenderer = defineComponent({
  name: 'AppDisplayFileRenderer',
  props: { value: { type: null, default: undefined } },
  setup(props) {
    return () => {
      if (props.value == null || (Array.isArray(props.value) && props.value.length === 0)) return h('span', '-')
      const files = Array.isArray(props.value) ? props.value : [props.value]
      return h(
        'div',
        { class: 'flex flex-col gap-1' },
        files.map((file, index) => h(FileComponent, { key: index, asset: file as AssetValue, style: 'link' }))
      )
    }
  },
})

const tagsRenderer = defineComponent({
  name: 'AppDisplayTagsRenderer',
  props: {
    value: { type: null, default: undefined },
    color: { type: String as PropType<ChipColor | null>, default: 'neutral' },
    variant: { type: String as PropType<InstanceType<typeof StatusChip>['$props']['variant']>, default: 'tonal' },
  },
  setup(props) {
    return () => {
      if (!Array.isArray(props.value) || props.value.length === 0) return h('span', '-')
      return h(
        'div',
        { class: 'flex flex-wrap gap-1' },
        props.value.map((item, index) => h(StatusChip, { key: index, color: props.color, variant: props.variant, label: String(item) }))
      )
    }
  },
})

declare module '@southneuhof/loom/renderers' {
  interface DisplayRendererComponents {
    chip: typeof chipRenderer
    tags: typeof tagsRenderer
    image: typeof imageRenderer
    file: typeof fileRenderer
  }
}

export const appDisplayRenderers = {
  chip: chipRenderer,
  tags: tagsRenderer,
  image: imageRenderer,
  file: fileRenderer,
} satisfies DisplayRendererRegistriesInput
