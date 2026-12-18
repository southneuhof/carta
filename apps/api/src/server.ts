import { serve } from '@hono/node-server'
import { app } from './app'
import { closeDb, getDatabaseTarget, getDb } from './db'
import { getStorageTarget } from './storage/target'

const port = Number(process.env.API_PORT)
if (!port) throw new Error('API_PORT is not set.')

getDb()
const target = getDatabaseTarget()
if (target.kind === 'pglite') {
  console.log(`Using embedded PGlite at ${target.directory} for local development. Switch DATABASE_URL to PostgreSQL before deploying.`)
}
if (process.env.S3_ENDPOINT?.trim() && process.env.S3_BUCKET?.trim()) {
  const storageTarget = getStorageTarget()
  if (storageTarget.kind === 'local') {
    console.log(`Using local file storage at ${storageTarget.bucketDirectory} for local development. Switch S3_ENDPOINT to an S3 service before deploying.`)
  }
}
const server = serve({ fetch: app.fetch, port }, () => console.log(`Listening on port ${port}`))

let stopping = false
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    if (stopping) return
    stopping = true
    server.close((error) => {
      if (error) {
        console.error(error)
        process.exitCode = 1
      }
      void closeDb().catch((error) => {
        console.error(error)
        process.exitCode = 1
      })
    })
  })
}
