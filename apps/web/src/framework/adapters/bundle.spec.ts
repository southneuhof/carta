import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { permissions } from '@/stores/permissions'
import { accessAdapter } from './bundle'

beforeEach(() => setActivePinia(createPinia()))

describe('web access adapter', () => {
  it('gives server operations priority for record access', () => {
    permissions().build(['manage-projects'])
    const record = { id: 'project-1', allowedOperations: ['detail', 'delete'] }

    expect(accessAdapter.allows({ operation: 'detail', permission: 'view-projects', record })).toBe(true)
    expect(accessAdapter.allows({ operation: 'detail', permission: 'manage-projects', record: { allowedOperations: ['update'] } })).toBe(false)
    expect(accessAdapter.allows({ operation: 'update', permission: 'manage-projects', record })).toBe(false)
    expect(accessAdapter.allows({ operation: 'delete', permission: 'manage-projects', record })).toBe(true)
  })

  it('checks exact effective grants for collections and records without a policy', () => {
    permissions().build(['list-projects', 'create-projects', 'detail-users'])
    const record = { allowedOperations: ['update'] }

    expect(accessAdapter.allows({ operation: 'list', permission: 'list-projects', record })).toBe(true)
    expect(accessAdapter.allows({ operation: 'create', permission: 'create-projects', record })).toBe(true)
    expect(accessAdapter.allows({ operation: 'list', permission: 'denied-scope', record: { allowedOperations: ['list'] } })).toBe(false)
    expect(accessAdapter.allows({ operation: 'detail', permission: 'detail-users' })).toBe(true)
    expect(accessAdapter.allows({ operation: 'detail', permission: 'users.detail' })).toBe(false)
  })

  it('denies malformed or empty record operations even without an explicit grant', () => {
    expect(accessAdapter.allows({ operation: 'delete', permission: null, record: { allowedOperations: 'delete' } })).toBe(false)
    expect(accessAdapter.allows({ operation: 'delete', permission: null, record: { allowedOperations: ['delete', 7] } })).toBe(false)
    expect(accessAdapter.allows({ operation: 'delete', permission: null, record: { allowedOperations: [] } })).toBe(false)
    expect(accessAdapter.allows({ operation: 'delete', permission: null, record: {} })).toBe(true)
    expect(accessAdapter.allows({ operation: 'delete', permission: null, record: { allowedOperations: ['delete'] } })).toBe(true)
  })
})
