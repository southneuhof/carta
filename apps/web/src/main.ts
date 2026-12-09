import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { configureParser, parse } from '@southneuhof/utilities/parse'
import { beginPageReadiness, FrameworkPlugin, markPageNavigationSettled, setPageReadinessError } from '@southneuhof/loom'
import { FileManagerPlugin } from '@southneuhof/loom/file-manager'
import { calendarPeriodRenderers } from '@southneuhof/loom/inputs/calendar-period'
import { createFrameworkAdapters } from './framework/adapters/bundle'
import { fileManagerOptions } from './framework/adapters/fileManager'
import { appDisplayRenderers } from './framework/display/renderers'
import { dictionary } from '@/configs/dictionary'
import App from './App.vue'
import router from './router'
import './assets/main.css'
import 'vue-sonner/style.css'
import 'remixicon/fonts/remixicon.css'

const app = createApp(App)
beginPageReadiness()
router.beforeEach(() => beginPageReadiness())
router.afterEach(() => markPageNavigationSettled())
router.onError((error) => setPageReadinessError(error))
configureParser({ locale: 'en-US', currency: 'USD', dictionary })
declare module 'vue' {
  export interface ComponentCustomProperties {
    $parse: (key: string, value: string | number, mode?: 'dictionary' | 'parser') => any
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  app.use(createPinia())
  app.use(FrameworkPlugin, {
    adapters: createFrameworkAdapters(router),
    renderers: { form: calendarPeriodRenderers, display: appDisplayRenderers },
    uiDefaults: { locale: 'en-US' },
  })
  app.use(FileManagerPlugin, fileManagerOptions)
  app.use(router)
  app.config.globalProperties.$parse = parse

  app.config.errorHandler = (err) => {
    console.error('Global error handler :: ', err)
  }

  await router.isReady()
  app.mount('#app')
})
