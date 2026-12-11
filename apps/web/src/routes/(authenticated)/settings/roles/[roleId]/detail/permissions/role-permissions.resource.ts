import { defineResource, defineTable } from '@southneuhof/loom'
import { appLabels } from '@/configs/labels'
import { api, collectionQueryFields } from '@/framework/api'
import { z } from 'zod/v4'

const path = '/roles/{roleId}/permissions'
const changePath = '/roles/{roleId}/permissions/{permissionId}'
const rolePermissionRecordSchema = api.recordSchema(path)
const querySchema = z.object({ ...collectionQueryFields, sort_by: z.enum(['permissionCode', 'name', 'description', 'assigned']).optional() })
const loadList = api.collection(path, { querySchema })
const assign = api.mutate('PUT', changePath)
const unassign = api.mutate('DELETE', changePath)

export type RolePermission = z.output<typeof rolePermissionRecordSchema>

const rolePermissionLabels = { ...appLabels, permissionCode: 'Permission code', name: 'Permission name', description: 'Description', assigned: 'Assigned' }

const rolePermissionsTable = defineTable({
  schema: rolePermissionRecordSchema,
  labels: rolePermissionLabels,
  columns: {
    permissionCode: { sortable: true },
    name: { sortable: true },
    description: { class: 'line-clamp-3 text-ellipsis' },
    assigned: { sortable: true },
  },
})

export const rolePermissions = defineResource({
  key: 'role-permissions',
  identity: (record: { id: string }) => record.id,
  list: {
    permission: api.permission('GET', path),
    table: { ...rolePermissionsTable, querySchema, load: loadList },
  },
  actions: {
    set: {
      run: (roleId: string, permissionId: string, assigned: boolean) => (assigned ? assign : unassign)({ params: { path: { roleId, permissionId } } }),
      permission: (_roleId: string, _permissionId: string, assigned: boolean) => api.permission(assigned ? 'PUT' : 'DELETE', changePath),
    },
  },
})
