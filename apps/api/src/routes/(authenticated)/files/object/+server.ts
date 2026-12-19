import { conflict, errorEnvelopeSchema, forbidden, forScope, notFound } from '@southneuhof/sprindle'
import { eq } from 'drizzle-orm'
import { z } from 'zod/v4'
import { getDb, transactional } from '../../../../db'
import { createPresignedDownload, deleteObject } from '../../../../storage'
import { uploadKey } from '../../../../storage/assets'
import { canReadStoredFile } from '../ownership'
import { storedFiles } from '../schema'
import type { Scope } from './$types'

const { defineRoute } = forScope<Scope>()

const objectKeySchema = z.object({ key: uploadKey })

export const GET = defineRoute({
  query: objectKeySchema,
  response: {
    status: 302,
    schema: z.void(),
    headers: { Location: z.string().url(), 'Cache-Control': z.string() },
  },
  action: async ({ c, identity, query }) => {
    const actor = await identity()
    const [file] = await getDb().select().from(storedFiles).where(eq(storedFiles.key, query.key)).limit(1)
    if (!file) throw notFound('File not found.')
    if (!await canReadStoredFile(file, actor)) throw forbidden('Access to this file is denied.')
    const signed = await createPresignedDownload(query.key)
    c.header('Cache-Control', 'private, max-age=600')
    return c.redirect(signed.url)
  },
})

export const DELETE = defineRoute({
  ...transactional(),
  input: objectKeySchema,
  response: z.object({ ok: z.literal(true) }),
  errors: {
    409: errorEnvelopeSchema,
  },
  action: async ({ identity, input }) => {
    const actor = await identity()
    const db = getDb()
    const [file] = await db.select().from(storedFiles).where(eq(storedFiles.key, input.key)).limit(1).for('update')
    if (!file) throw notFound('File not found.')
    if (file.status === 'attached') throw conflict('File is attached to a record.')
    if (file.uploadedByUserId !== actor.userId) throw forbidden('Access to this file is denied.')
    await db.delete(storedFiles).where(eq(storedFiles.key, input.key))
    return { ok: true as const }
  },
  after: async ({ input }) => {
    await deleteObject(input.key)
  },
})
