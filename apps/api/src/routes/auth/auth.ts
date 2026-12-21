import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth/minimal'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod/v4'
import { getDb, hasRequestDb, type Db } from '../../db'
import { getAssetRequestOrigin } from '../../storage/assets'
import { users } from '../(authenticated)/users/schema'
import { accounts, sessions, verifications } from './schema'

const schema = { users, sessions, accounts, verifications }

function requiredEnv(name: 'BETTER_AUTH_SECRET') {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is required.`)
  return value
}

function normalizeOrigin(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed) return undefined
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  return new URL(candidate).origin
}

export function resolveAuthOrigins(
  env: NodeJS.ProcessEnv = process.env,
  fallbackOrigin?: string,
): { baseURL: string; trustedOrigins: string[] } {
  const explicitBaseUrl = env.BETTER_AUTH_URL?.trim()
  const vercelBaseUrl = env.VERCEL_ENV === 'preview'
    ? normalizeOrigin(env.VERCEL_BRANCH_URL) ?? normalizeOrigin(env.VERCEL_URL)
    : normalizeOrigin(env.VERCEL_PROJECT_PRODUCTION_URL) ?? normalizeOrigin(env.VERCEL_URL)
  const normalizedFallback = normalizeOrigin(fallbackOrigin)
  const baseURL = explicitBaseUrl || vercelBaseUrl || normalizedFallback
  if (!baseURL) throw new Error('BETTER_AUTH_URL is required.')

  const appOrigins = (env.APP_ORIGIN ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
  const vercelOrigins = [env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL]
    .map(normalizeOrigin)
    .filter((origin): origin is string => Boolean(origin))

  return {
    baseURL,
    trustedOrigins: [...new Set([...appOrigins, ...vercelOrigins, ...(normalizedFallback ? [normalizedFallback] : [])])],
  }
}

function createAuth(db: Db, allowSignUp: boolean) {
  const adapter = drizzleAdapter(db, { provider: 'pg', schema, usePlural: true })
  const { baseURL, trustedOrigins } = resolveAuthOrigins(
    process.env,
    hasRequestDb() ? getAssetRequestOrigin() : undefined,
  )
  return betterAuth({
    secret: requiredEnv('BETTER_AUTH_SECRET'),
    baseURL,
    trustedOrigins,
    database: (options) => {
      const database = adapter(options)
      const findOne = database.findOne
      database.findOne = async <T>(args: Parameters<typeof findOne>[0]): Promise<T | null> => {
        const [filter] = args.where
        if (args.model !== 'session' || args.join?.user !== true || args.select ||
          args.where.length !== 1 || filter?.field !== 'token' ||
          (filter.operator && filter.operator !== 'eq') || typeof filter.value !== 'string') return findOne<T>(args)

        const [row] = await db.select({
          session: sessions,
          user: { id: users.id, name: users.name, email: users.email, emailVerified: users.emailVerified, image: users.image, createdAt: users.createdAt, updatedAt: users.updatedAt },
        }).from(sessions)
          .innerJoin(users, and(eq(users.id, sessions.userId), eq(users.statusCode, 'active')))
          .where(eq(sessions.token, filter.value))
        return row ? { ...row.session, user: row.user } as T : null
      }
      return database
    },
    emailAndPassword: { enabled: true, disableSignUp: !allowSignUp, maxPasswordLength: 200 },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const [user] = await db.select({ statusCode: users.statusCode }).from(users).where(eq(users.id, session.userId)).limit(1)
            return user?.statusCode === 'active'
          },
        },
      },
    },
  })
}

type AuthInstance = ReturnType<typeof createAuth>
const instances = { standard: new WeakMap<Db, AuthInstance>(), signUp: new WeakMap<Db, AuthInstance>() }

function resolveAuth(allowSignUp: boolean) {
  const db = getDb()
  const cache = allowSignUp ? instances.signUp : instances.standard
  const current = cache.get(db) ?? createAuth(db, allowSignUp)
  cache.set(db, current)
  return current
}

export const getAuth = () => resolveAuth(false)
export const getSignUpAuth = () => resolveAuth(true)

const providerErrorSchema = z.object({ code: z.string().optional(), message: z.string().optional() })

export async function authResponse(request: Request) {
  const response = await getAuth().handler(request)
  if (response.status < 400) return response
  const headers = new Headers(response.headers)
  headers.delete('Content-Length')
  headers.delete('Content-Type')
  const options = { status: response.status, headers }
  if (response.status >= 500) return Response.json({ error: 'internal_error' }, options)
  const { data } = providerErrorSchema.safeParse(await response.json().catch(() => undefined))
  return Response.json({ error: data?.code ?? 'auth_error', ...(data?.message ? { message: data.message } : {}) }, options)
}
