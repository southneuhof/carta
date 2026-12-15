import { forbidden, unauthorized } from '@southneuhof/sprindle'
import type { RequestArgs } from '@southneuhof/sprindle'
import type { PermissionCode } from './authorization/catalog'
import { resolveIdentity, type OrgIdentity } from './authorization'

export type { OrgIdentity }

type SessionLike = { user?: { id?: unknown } }
type IdentityArgs = Pick<RequestArgs, 'c' | 'identity'>

declare module 'hono' {
  interface ContextVariableMap {
    orgIdentity?: Promise<OrgIdentity | null>
  }
}

async function loadOrgIdentity(args: IdentityArgs) {
  const session = await args.identity() as SessionLike | null
  const id = session?.user?.id
  return typeof id === 'string' && id ? resolveIdentity(id) : null
}

export async function requireOrgIdentity(args: IdentityArgs): Promise<OrgIdentity> {
  let pending = args.c.get('orgIdentity')
  if (!pending) {
    pending = loadOrgIdentity(args)
    args.c.set('orgIdentity', pending)
  }
  const identity = await pending
  if (!identity) throw unauthorized()
  return identity
}

export function requirePermission(code: PermissionCode) {
  return {
    meta: { permission: code },
    async authorize(args: IdentityArgs) {
      const identity = await requireOrgIdentity(args)
      if (!identity.permissions.has(code)) throw forbidden(`Missing permission "${code}".`)
    },
  }
}
