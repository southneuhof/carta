import type { OrgIdentity } from '../authorization'

const identityCache = new Map<string, { expiresAt: number; value: Promise<OrgIdentity | null> }>()

export function invalidateIdentityCache(userId?: string) {
  if (userId === undefined) identityCache.clear()
  else identityCache.delete(userId)
}

export function cachedIdentity(userId: string, load: (userId: string) => Promise<OrgIdentity | null>): Promise<OrgIdentity | null> {
  const now = Date.now()
  const cached = identityCache.get(userId)
  if (cached && cached.expiresAt > now) return cached.value

  identityCache.delete(userId)
  if (identityCache.size >= 500) {
    const oldest = identityCache.keys().next()
    if (!oldest.done) identityCache.delete(oldest.value)
  }
  const value = load(userId).catch((error) => {
    if (identityCache.get(userId)?.value === value) identityCache.delete(userId)
    throw error
  })
  identityCache.set(userId, { expiresAt: now + 30_000, value })
  return value
}
