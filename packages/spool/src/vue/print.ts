import { defineComponent, h, onScopeDispose, ref, shallowRef, toValue, type MaybeRefOrGetter, type PropType } from 'vue'
import { preparePrint, type ExportStyles, type PageOrientation, type PreparedPrint } from '../print'
import { PRINT_ATTR } from '../sheets'

export interface UsePrintOptions {
  target: MaybeRefOrGetter<HTMLElement | null | undefined>
  styles?: ExportStyles
  title?: MaybeRefOrGetter<string | undefined>
  orientation?: PageOrientation
}

export function usePrint(options: UsePrintOptions) {
  const state = ref<'idle' | 'preparing' | 'ready' | 'printing' | 'error'>('idle')
  const error = shallowRef<unknown>(null)
  let current: PreparedPrint | undefined
  let controller: AbortController | undefined

  function dispose() {
    controller?.abort()
    current?.dispose()
    current = undefined
    state.value = 'idle'
  }

  async function prepare() {
    dispose()
    controller = new AbortController()
    const active = controller
    state.value = 'preparing'
    error.value = null
    try {
      const target = toValue(options.target)
      if (!target) throw new Error('The export target is not mounted.')
      const title = toValue(options.title)
      const result = await preparePrint({
        target, signal: active.signal,
        ...(options.orientation ? { orientation: options.orientation } : {}),
        ...(options.styles ? { styles: options.styles } : {}),
        ...(title ? { title } : {}),
      })
      if (active.signal.aborted) { result.dispose(); active.signal.throwIfAborted() }
      current = result
      state.value = 'ready'
      return result
    } catch (cause) {
      if (!active.signal.aborted) { error.value = cause; state.value = 'error' }
      throw cause
    }
  }

  async function print() {
    const prepared = await prepare()
    state.value = 'printing'
    prepared.frame.contentWindow?.addEventListener('afterprint', dispose, { once: true })
    try { prepared.print() } catch (cause) { dispose(); error.value = cause; state.value = 'error'; throw cause }
  }

  onScopeDispose(dispose)
  return { state, error, prepare, print, dispose }
}

export const PrintHeader = defineComponent({
  name: 'PrintHeader',
  props: { repeat: { type: String as PropType<'once' | 'every-page'>, default: 'once' } },
  setup(props, { slots }) { return () => h('header', { [PRINT_ATTR.header]: props.repeat }, slots.default?.()) },
})

export const PrintFooter = defineComponent({
  name: 'PrintFooter',
  setup(_, { slots }) { return () => h('footer', { [PRINT_ATTR.footer]: 'every-page' }, slots.default?.()) },
})

export const PrintPageBreak = defineComponent({
  name: 'PrintPageBreak',
  setup() { return () => h('div', { [PRINT_ATTR.break]: '', 'aria-hidden': 'true' }) },
})

export const PrintKeepTogether = defineComponent({
  name: 'PrintKeepTogether',
  setup(_, { slots }) { return () => h('section', { [PRINT_ATTR.keep]: '' }, slots.default?.()) },
})
