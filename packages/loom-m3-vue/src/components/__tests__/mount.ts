import { onTestFinished } from 'vitest'
import { createApp } from 'vue'
import type { VNode } from 'vue'
import './styles.css'

export function mount(render: () => VNode) {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render })
  app.mount(host)
  onTestFinished(() => {
    app.unmount()
    host.remove()
  })
}
