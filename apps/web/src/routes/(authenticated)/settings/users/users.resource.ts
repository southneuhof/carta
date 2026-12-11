import { defineDetail, defineForm, defineResource, defineTable } from '@southneuhof/loom'
import { appDisplayPresets } from '@/configs/display-presets'
import { appInputPresets } from '@/configs/input-presets'
import { appLabels } from '@/configs/labels'
import { api, collectionQueryFields } from '@/framework/api'
import { z } from 'zod/v4'
import { createUserFormSchema, userUpdateFormSchema } from './users.schema'

const userRecordSchema = api.recordSchema('/users/detail/{id}')
const loadDetail = api.record('/users/detail/{id}')
const querySchema = z.object({ ...collectionQueryFields, sort_by: z.enum(['name', 'email']).optional() })
const loadList = api.collection('/users/list', { querySchema })
const loadRoleOptions = api.collection('/roles/list', { query: { pageSize: 200 } })

const userLabels = { ...appLabels, roleIds: 'Roles', password: 'Password', createdAt: 'Created At', updatedAt: 'Updated At' }

const usersTable = defineTable({
  schema: userRecordSchema,
  labels: userLabels,
  columns: {
    name: { sortable: true },
    email: { sortable: true },
    statusCode: { ...appDisplayPresets.statusCode, align: 'center' },
    createdAt: { ...appDisplayPresets.createdAt, class: 'min-w-max whitespace-nowrap' },
  },
})

const userDetail = defineDetail({
  schema: userRecordSchema,
  labels: userLabels,
  fields: {
    name: {},
    email: {},
    statusCode: appDisplayPresets.statusCode,
    createdAt: appDisplayPresets.createdAt,
    updatedAt: appDisplayPresets.updatedAt,
  },
})

const userCreateForm = defineForm({
  schema: createUserFormSchema,
  labels: userLabels,
  fields: {
    name: appInputPresets.name,
    email: appInputPresets.email,
    password: { renderer: 'text', props: { type: 'password' } },
    roleIds: {
      renderer: 'checkbox-group',
      props: {
        load: async (context) => (await loadRoleOptions(context)).data.filter((role) => role.active),
        pick: 'id',
        view: 'name',
      },
    },
  },
  submit: (body) => api.call('POST', '/users/create', { body }),
})

const userUpdateForm = defineForm({
  schema: userUpdateFormSchema,
  labels: userLabels,
  fields: { name: appInputPresets.name, statusCode: appInputPresets.statusCode },
})

export const users = defineResource({
  key: 'users',
  identity: (record: { id: string }) => record.id,
  list: {
    permission: api.permission('GET', '/users/list'),
    route: { name: 'settings-users' },
    table: { ...usersTable, querySchema, load: loadList },
  },
  create: {
    permission: api.permission('POST', '/users/create'),
    route: { name: 'settings-users-create' },
    form: userCreateForm,
  },
  detail: {
    permission: api.permission('GET', '/users/detail/{id}'),
    route: { name: 'settings-users-detail', params: (id) => ({ userId: String(id) }) },
    title: 'User Detail',
    detail: () => ({ ...userDetail, load: loadDetail }),
  },
  update: {
    permission: api.permission('PATCH', '/users/update/{id}'),
    route: { name: 'settings-users-edit', params: (id) => ({ userId: String(id) }) },
    load: loadDetail,
    toDraft: (record) => ({ name: record.name, statusCode: record.statusCode }),
    form: ({ id }) => ({
      ...userUpdateForm,
      submit: (output: (typeof userUpdateFormSchema)['_output']) => api.call('PATCH', '/users/update/{id}', { params: { path: { id: String(id) } }, body: output }),
    }),
  },
})
