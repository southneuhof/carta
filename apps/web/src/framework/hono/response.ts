import type { StatusCode } from 'hono/utils/http-status'
import type { HonoResponseOf } from './contracts'

export async function parseHonoResponse<TEndpoint, TStatus extends StatusCode = 200>(response: Response): Promise<HonoResponseOf<TEndpoint, TStatus>> {
  if (response.ok) return (await response.json()) as HonoResponseOf<TEndpoint, TStatus>
  const value: unknown = await response.json().catch(() => undefined)
  const details = value && typeof value === 'object' ? value : { message: typeof value === 'string' ? value : `HTTP ${response.status}` }
  const error = { ...details, status: response.status }
  for (const key of ['postWrite', 'writeOutcome', 'result', 'refresh']) Reflect.deleteProperty(error, key)
  throw error
}
