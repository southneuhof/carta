import * as core from '@southneuhof/loom-m3-core'
import '@southneuhof/loom-m3-core/styles/core.css'
import * as ui from '@southneuhof/loom-m3-react'
import { createElement, useState } from 'react'
import { createRoot } from 'react-dom/client'
import 'virtual:legacy-react-styles'
import { installFixtures, renderFixtures } from './fixtures.mjs'

function element(name, props, children, namedSlots = {}) {
  return createElement(ui[name] ?? name, { ...props, ...namedSlots }, children)
}

function Fixture(props) {
  const [state, setState] = useState({})
  return renderFixtures({
    adapter: 'react', h: element, state, ...props,
    set: (key, value) => setState(old => ({ ...old, [key]: value })),
  })
}

const root = createRoot(document.querySelector('#app'))
installFixtures(ui, core, props => root.render(createElement(Fixture, { ...props, key: props.revision })))
