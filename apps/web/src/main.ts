import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { configureParser, parse } from '@southneuhof/utilities/parse'
import { createPageReadiness, createResourceRuntime, FrameworkPlugin } from '@southneuhof/loom'
import { FileManagerPlugin } from '@southneuhof/loom/file-manager'
import { calendarPeriodRenderers } from '@southneuhof/loom/inputs/calendar-period'
import { createFrameworkAdapters } from './framework/adapters/bundle'
import { fileManagerOptions } from './framework/adapters/fileManager'
import { appDisplayRenderers } from './framework/display/renderers'
import { dictionary } from '@/configs/dictionary'
import App from './App.vue'
import router from './router'
import { createResourceAccessGuard } from './router/guards'
import { permissionResource } from './routes/(authenticated)/settings/permissions/permissions.resource'
import { roles } from './routes/(authenticated)/settings/roles/roles.resource'
import { rolePermissions } from './routes/(authenticated)/settings/roles/[roleId]/detail/permissions/role-permissions.resource'
import { users } from './routes/(authenticated)/settings/users/users.resource'
import { roleAssignments } from './routes/(authenticated)/settings/users/[userId]/detail/role-assignments/role-assignments.resource'
import './assets/main.css'
import 'vue-sonner/style.css'
import 'remixicon/fonts/remixicon.css'

const app = createApp(App)
const readiness = createPageReadiness(document.documentElement)
readiness.begin()
router.beforeEach(readiness.begin)
router.afterEach(readiness.settle)
router.onError(readiness.fail)
configureParser({ locale: 'en-US', currency: 'USD', dictionary })
declare module 'vue' {
  export interface ComponentCustomProperties {
    $parse: (key: string, value: string | number, mode?: 'dictionary' | 'parser') => any
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  app.use(createPinia())
  const runtime = createResourceRuntime({ adapters: createFrameworkAdapters(router) })
  router.beforeResolve(createResourceAccessGuard(runtime, [permissionResource, roles, rolePermissions, users, roleAssignments]))
  app.use(FrameworkPlugin, {
    runtime,
    readiness,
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
