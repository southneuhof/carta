import { createResourceRuntime, FrameworkPlugin, type createPageReadiness } from '@southneuhof/loom'
import { FileManagerPlugin } from '@southneuhof/loom/file-manager'
import { calendarPeriodRenderers } from '@southneuhof/loom/inputs/calendar-period'
import type { App } from 'vue'
import type { Router } from 'vue-router'
import { createResourceAccessGuard } from '@/router/guards'
import { permissionResource } from '@/routes/(authenticated)/settings/permissions/permissions.resource'
import { roles } from '@/routes/(authenticated)/settings/roles/roles.resource'
import { rolePermissions } from '@/routes/(authenticated)/settings/roles/[roleId]/detail/permissions/role-permissions.resource'
import { users } from '@/routes/(authenticated)/settings/users/users.resource'
import { roleAssignments } from '@/routes/(authenticated)/settings/users/[userId]/detail/role-assignments/role-assignments.resource'
import { createFrameworkAdapters } from './adapters/bundle'
import { fileManagerOptions } from './adapters/fileManager'
import { appDisplayRenderers } from './display/renderers'

export function installAuthenticatedApp(app: App, router: Router, readiness: ReturnType<typeof createPageReadiness>) {
  const runtime = createResourceRuntime({ adapters: createFrameworkAdapters(router) })
  const guard = createResourceAccessGuard(runtime, [permissionResource, roles, rolePermissions, users, roleAssignments])
  app.use(FrameworkPlugin, {
    runtime,
    readiness,
    renderers: { form: calendarPeriodRenderers, display: appDisplayRenderers },
    uiDefaults: { locale: 'en-US' },
  })
  app.use(FileManagerPlugin, fileManagerOptions)
  return guard
}
