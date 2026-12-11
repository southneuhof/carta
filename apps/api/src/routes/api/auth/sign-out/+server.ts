import { defineRoute } from '@southneuhof/sprindle'
import type { TypedResponse } from 'hono'
import { getAuth } from '../../../auth/auth'

export const POST = defineRoute({
  action: async ({ c }) => {
    const raw = c.req.raw
    const request = raw.headers.get('Content-Length') === '0'
      ? new Request(raw.url, { method: raw.method, headers: raw.headers, signal: raw.signal })
      : raw
    return await getAuth().handler(request) as Response & TypedResponse<{ success: boolean }, 200, 'json'>
  },
})
