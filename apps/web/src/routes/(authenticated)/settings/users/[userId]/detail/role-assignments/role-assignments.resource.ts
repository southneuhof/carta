import { defineResource, defineTable, type CollectionLoadContext } from '@southneuhof/loom'
import { appDisplayPresets } from '@/configs/display-presets'
import { appLabels } from '@/configs/labels'
import { api } from '@/framework/api'
import { z } from 'zod/v4'

const path = '/users/{userId}/role-assignments'
const changePath = '/users/{userId}/role-assignments/{roleId}'
const roleAssignmentRecordSchema = api.recordSchema(path)
const querySchema = z.object({ search: z.string().optional() })
const loadList = api.collection(path)
const assign = api.mutate('PUT', changePath)
const unassign = api.mutate('DELETE', changePath)

export type RoleAssignment = z.output<typeof roleAssignmentRecordSchema>

const assignmentLabels = { ...appLabels, roleCode: 'Code', name: 'Name', description: 'Description' }

const roleAssignmentsTable = defineTable({
  schema: roleAssignmentRecordSchema,
  labels: assignmentLabels,
  columns: {
    roleCode: {},
    name: {},
    description: { class: 'line-clamp-3 text-ellipsis' },
    active: appDisplayPresets.active,
  },
})

export const roleAssignments = defineResource({
  key: 'role-assignments',
  identity: (record: { id: string }) => record.id,
  list: {
    permission: api.permission('GET', path),
    table: {
      ...roleAssignmentsTable,
      querySchema,
      pagination: false,
      async load(context: CollectionLoadContext<z.output<typeof querySchema>>) {
        const { data } = await loadList({ query: {}, signal: context.signal, searchParameters: context.searchParameters })
        const search = querySchema.parse(context.query).search?.trim().toLowerCase()
        return { data: search ? data.filter((row) => [row.roleCode, row.name, row.description].some((value) => value?.toLowerCase().includes(search))) : data }
      },
    },
  },
  actions: {
    set: {
      run: (userId: string, roleId: string, assigned: boolean) => (assigned ? assign : unassign)({ params: { path: { userId, roleId } } }),
      permission: (_userId: string, _roleId: string, assigned: boolean) => api.permission(assigned ? 'PUT' : 'DELETE', changePath),
    },
  },
})
