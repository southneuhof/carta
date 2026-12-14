import type { Router } from 'vue-router'
import type { AccessAdapter, FrameworkAdaptersInput, UiAdapter } from '@southneuhof/loom'
import { dataAdapter } from './data/normalize'
import { createRouteQueryAdapter } from './query/routeQuery'
import { useColorPreference } from '@/stores/colorpreference'
import { hasPermission, identity } from '@/framework/identity'
import { assetAdapter } from './assets'

export function recordAllows(record: unknown, operation: string): boolean {
  const operations = (record as { allowedOperations?: unknown } | undefined)?.allowedOperations
  return Array.isArray(operations) && operations.every((name: unknown) => typeof name === 'string' && name.length > 0) && operations.includes(operation)
}

function hasOperationDeclaration(record: unknown): record is Record<string, unknown> {
  return typeof record === 'object' && record !== null && !Array.isArray(record) && Object.hasOwn(record, 'allowedOperations')
}

export const accessAdapter: AccessAdapter = {
  allows: ({ operation, permission, record }) => {
    if ((operation === 'update' || operation === 'delete') && hasOperationDeclaration(record)) {
      return recordAllows(record, operation)
    }
    return allowsPermission(permission)
  },
}

export function allowsPermission(permission: string | null | undefined): boolean {
  if (!permission) return true
  return hasPermission(permission)
}

export const uiAdapter: UiAdapter = {
  colorPreference: () => ({ value: useColorPreference().value }),
}

export function createFrameworkAdapters(router: Router): FrameworkAdaptersInput {
  return {
    data: dataAdapter,
    access: accessAdapter,
    principalKey: () => identity.value?.userId,
    query: createRouteQueryAdapter(router),
    ui: uiAdapter,
    assets: assetAdapter,
  }
}
