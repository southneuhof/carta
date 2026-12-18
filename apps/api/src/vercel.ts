import { getRequestListener } from '@hono/node-server'
import { app } from './app'
import { createMountedFetch } from './mount'

export const vercelFetch = createMountedFetch(app.fetch, {
  basePath: process.env.CARTA_API_BASE_PATH ?? '/_api',
  pathParam: '__carta_path',
})

export default getRequestListener(vercelFetch)
