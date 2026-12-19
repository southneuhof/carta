import { getRequestListener } from '@hono/node-server'
import { app } from './app'
import { createMountedFetch } from './mount'

export const vercelFetch = createMountedFetch(app.fetch, { pathParam: '__carta_path' })

export default getRequestListener(vercelFetch)
