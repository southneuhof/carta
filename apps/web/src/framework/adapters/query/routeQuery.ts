import { watch } from 'vue'
import type { LocationQuery, Router } from 'vue-router'
import type { QueryLocationAdapter, QueryNamespace, QueryValues } from '@southneuhof/loom'

function prefixOf(namespace: QueryNamespace) {
  return `${namespace}.`
}

function stringify(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (Array.isArray(value)) return value.length ? value.join(',') : undefined
  return String(value)
}

function equalQuery(left: Record<string, unknown>, right: Record<string, unknown>): boolean {
  const leftKeys = Object.keys(left)
  const rightKeys = Object.keys(right)
  if (leftKeys.length !== rightKeys.length) return false
  return leftKeys.every((key) => {
    if (!Object.hasOwn(right, key)) return false
    const a = left[key]
    const b = right[key]
    if (Array.isArray(a) && Array.isArray(b)) {
      return a.length === b.length && a.every((item, index) => item === b[index])
    }
    return a === b
  })
}

export function readNamespace(query: Record<string, unknown>, namespace: QueryNamespace): QueryValues {
  const prefix = prefixOf(namespace)
  const values: QueryValues = {}
  for (const [key, value] of Object.entries(query)) {
    if (!key.startsWith(prefix)) continue
    values[key.slice(prefix.length)] = Array.isArray(value) ? value[0] : value
  }
  return values
}

export function mergeNamespace(query: LocationQuery, namespace: QueryNamespace, values: QueryValues): LocationQuery {
  const prefix = prefixOf(namespace)
  const next: LocationQuery = {}

  for (const [key, value] of Object.entries(query)) {
    if (key.startsWith(prefix)) continue
    next[key] = value
  }

  for (const [key, value] of Object.entries(values)) {
    const serialized = stringify(value)
    if (serialized !== undefined) next[`${prefix}${key}`] = serialized
  }

  return next
}

export function createRouteQueryAdapter(router: Router): QueryLocationAdapter {
  return {
    read: (namespace) => readNamespace(router.currentRoute.value.query, namespace),

    write: (namespace, values) => {
      const current = router.currentRoute.value.query
      const next = mergeNamespace(current, namespace, values)
      if (equalQuery(next, current)) return
      void router.replace({ query: next })
    },

    watch: (namespace, onChange) =>
      watch(
        () => readNamespace(router.currentRoute.value.query, namespace),
        (values, previous) => {
          if (equalQuery(values, previous)) return
          onChange(values)
        },
        { deep: true }
      ),
  }
}
