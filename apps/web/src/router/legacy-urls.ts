import type { LocationQuery, RouteLocationNormalized, RouteLocationRaw } from 'vue-router'

export function normalizeHashUrl(url: string): string | undefined {
  const index = url.indexOf('#/')
  return index === -1 ? undefined : url.slice(index + 1)
}

export function normalizeLegacyHashLocation(windowRef: Window = window): void {
  const normalized = normalizeHashUrl(windowRef.location.href)
  if (normalized) windowRef.history.replaceState(windowRef.history.state, '', normalized)
}

function first(value: LocationQuery[string]) {
  return Array.isArray(value) ? value[0] : value
}

export function legacyViewRedirect(to: Pick<RouteLocationNormalized, 'path' | 'query' | 'hash'>): RouteLocationRaw | undefined {
  for (const feature of ['roles', 'users']) {
    const { [`${feature}_view`]: view, [`${feature}_id`]: identity, ...query } = to.query
    const requested = first(view)
    if (requested == null) continue

    const base = `/settings/${feature}`
    const id = first(identity)
    if (requested === 'detail' || requested === 'update') {
      if (id) return { path: `${base}/${encodeURIComponent(id)}/${requested === 'detail' ? 'detail' : 'edit'}`, query }
      console.warn(`[web] Legacy ${feature} view "${requested}" had no ${feature}_id; showing the ${feature} list.`)
    } else if (requested !== 'list') {
      console.warn(`[web] Unknown legacy ${feature} view "${requested}"; showing the ${feature} list.`)
    }
    return { path: base, query }
  }

  const detail = /^\/settings\/(?:roles|users)\/([^/]+)\/?$/.exec(to.path)
  if (detail && detail[1] !== 'create') {
    return { path: `${to.path.replace(/\/$/, '')}/detail`, query: to.query, hash: to.hash }
  }
}
