import { defineDetail, defineResource, defineTable } from '@southneuhof/loom'
import { appDisplayPresets } from '@/configs/display-presets'
import { appLabels } from '@/configs/labels'
import { api, collectionQueryFields } from '@/framework/api'
import { z } from 'zod/v4'

const permissionsRecordSchema = api.recordSchema('/permissions/detail/{id}')
const loadDetail = api.record('/permissions/detail/{id}')
const querySchema = z.object({ ...collectionQueryFields, sort_by: z.enum(['permissionCode', 'name']).optional() })
const loadList = api.collection('/permissions/list', { querySchema })

const permissionLabels = { ...appLabels, permissionCode: 'Code', name: 'Name', description: 'Description' }

const permissionsTable = defineTable({
  schema: permissionsRecordSchema,
  labels: permissionLabels,
  columns: {
    permissionCode: { sortable: true },
    name: { sortable: true },
    description: { class: 'line-clamp-3 text-ellipsis' },
    active: appDisplayPresets.active,
  },
})

const permissionDetail = defineDetail({
  schema: permissionsRecordSchema,
  labels: permissionLabels,
  fields: {
    permissionCode: {},
    name: {},
    description: {},
    active: appDisplayPresets.active,
  },
})

export const permissionResource = defineResource({
  key: 'permissions',
  identity: (record: { id: string }) => record.id,
  list: {
    permission: api.permission('GET', '/permissions/list'),
    route: { name: 'settings-permissions' },
    table: { ...permissionsTable, querySchema, load: loadList },
  },
  detail: {
    permission: api.permission('GET', '/permissions/detail/{id}'),
    route: { name: 'settings-permissions-detail', params: (id) => ({ permissionId: String(id) }) },
    title: 'Permission',
    detail: () => ({ ...permissionDetail, load: loadDetail }),
  },
})
