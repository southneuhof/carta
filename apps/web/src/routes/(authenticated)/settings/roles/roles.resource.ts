import { defineDetail, defineForm, defineResource, defineTable } from '@southneuhof/loom'
import { appDisplayPresets } from '@/configs/display-presets'
import { appInputPresets } from '@/configs/input-presets'
import { appLabels } from '@/configs/labels'
import { api, collectionQueryFields } from '@/framework/api'
import { z } from 'zod/v4'

const rolesRecordSchema = api.recordSchema('/roles/detail/{id}')
const loadDetail = api.record('/roles/detail/{id}')
const querySchema = z.object({ ...collectionQueryFields, sort_by: z.enum(['roleCode', 'name']).optional() })
const loadList = api.collection('/roles/list', { querySchema })
const rolesCreateSchema = api.bodySchema('POST', '/roles/create').strip()
const rolesUpdateSchema = api.bodySchema('PATCH', '/roles/update/{id}').strip()

const roleLabels = { ...appLabels, roleCode: 'Role Code', name: 'Role Name', description: 'Description', createdAt: 'Created At' }

const rolesTable = defineTable({
  schema: rolesRecordSchema,
  labels: roleLabels,
  columns: {
    roleCode: { sortable: true },
    name: { sortable: true },
    active: appDisplayPresets.active,
  },
})

const roleDetail = defineDetail({
  schema: rolesRecordSchema,
  labels: roleLabels,
  fields: {
    roleCode: {},
    name: {},
    description: {},
    active: appDisplayPresets.active,
    createdAt: appDisplayPresets.createdAt,
  },
})

const roleForm = defineForm({
  schema: rolesCreateSchema,
  labels: roleLabels,
  fields: {
    roleCode: { renderer: 'text' },
    name: appInputPresets.name,
    description: appInputPresets.description,
    active: appInputPresets.active,
  },
  submit: (body) => api.call('POST', '/roles/create', { body }),
})

const roleUpdateForm = defineForm({
  schema: rolesUpdateSchema,
  labels: roleLabels,
  fields: {
    roleCode: { renderer: 'text' },
    name: appInputPresets.name,
    description: appInputPresets.description,
    active: appInputPresets.active,
  },
})

export const roles = defineResource({
  key: 'roles',
  identity: (record: { id: string }) => record.id,
  list: {
    permission: api.permission('GET', '/roles/list'),
    route: { name: 'settings-roles' },
    table: { ...rolesTable, querySchema, load: loadList },
  },
  create: {
    permission: api.permission('POST', '/roles/create'),
    route: { name: 'settings-roles-create' },
    form: roleForm,
  },
  detail: {
    permission: api.permission('GET', '/roles/detail/{id}'),
    route: { name: 'settings-roles-detail', params: (id) => ({ roleId: String(id) }) },
    title: 'Detail Role',
    detail: () => ({ ...roleDetail, load: loadDetail }),
  },
  update: {
    permission: api.permission('PATCH', '/roles/update/{id}'),
    route: { name: 'settings-roles-edit', params: (id) => ({ roleId: String(id) }) },
    load: loadDetail,
    toDraft: (record) => ({ roleCode: record.roleCode, name: record.name, description: record.description, active: record.active }),
    form: ({ id }) => ({
      ...roleUpdateForm,
      submit: (output: (typeof rolesUpdateSchema)['_output']) => api.call('PATCH', '/roles/update/{id}', { params: { path: { id: String(id) } }, body: output }),
    }),
  },
  delete: { permission: api.permission('DELETE', '/roles/delete/{id}'), run: (record) => api.call('DELETE', '/roles/delete/{id}', { params: { path: { id: record.id } } }) },
})
