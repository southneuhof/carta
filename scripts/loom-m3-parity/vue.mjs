import * as core from '@southneuhof/loom-m3-core'
import '@southneuhof/loom-m3-core/styles/core.css'
import * as ui from '@southneuhof/loom-m3-vue'
import { createApp, h, reactive, shallowRef } from 'vue'
import { installFixtures, renderFixtures } from './fixtures.mjs'

function element(name, props, children, namedSlots = {}) {
  if (!ui[name]) return h(name, props, children)
  const slots = Object.fromEntries(Object.entries(namedSlots).map(([key, content]) => [key, () => content]))
  if (children !== undefined) slots.default = () => children
  return h(ui[name], props, slots)
}

const sample = shallowRef()
const Fixture = {
  props: ['id', 'revision'],
  setup(props) {
    const state = reactive({})
    return () => renderFixtures({
      adapter: 'vue', h: element, state, ...props, set: (key, value) => { state[key] = value },
    })
  },
}

createApp({ render: () => sample.value && h(Fixture, { ...sample.value, key: sample.value.revision }) }).mount('#app')
installFixtures(ui, core, props => { sample.value = props })
