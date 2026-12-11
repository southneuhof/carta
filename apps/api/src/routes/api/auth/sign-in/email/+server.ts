import { defineRoute } from '@southneuhof/sprindle'
import type { TypedResponse } from 'hono'
import { cloneRawRequest } from 'hono/request'
import { z } from 'zod/v4'
import { getAuth } from '../../../../auth/auth'

type SignInOutput = {
  redirect: boolean
  token: string
  url?: string
  user: { id: string; name: string; email: string; emailVerified: boolean; image?: string | null; createdAt: string; updatedAt: string }
}

const signInInput = z.object({
  email: z.string(),
  password: z.string(),
  callbackURL: z.string().optional(),
  rememberMe: z.boolean().optional(),
})

export const POST = defineRoute({
  input: signInInput,
  middleware: [async (c, next) => {
    const mediaType = c.req.header('Content-Type')?.split(';')[0].trim().toLowerCase()
    if (mediaType === 'application/x-www-form-urlencoded') return getAuth().handler(c.req.raw)
    await next()
  }],
  action: async ({ c }) => await getAuth().handler(await cloneRawRequest(c.req)) as Response & TypedResponse<SignInOutput, 200, 'json'>,
})
