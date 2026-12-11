import { defineRoute } from '@southneuhof/sprindle'
import { z } from 'zod/v4'
import { createPresignedDownload, deleteObject } from '../../../../storage/s3'
import { uploadKey } from '../../../../schema'

const deleteObjectSchema = z.object({ key: uploadKey })

export const GET = defineRoute({
  action: async ({ c }) => {
    const key = uploadKey.parse(c.req.query('key'))
    const signed = await createPresignedDownload(key)
    c.header('Cache-Control', 'private, max-age=600')
    return c.redirect(signed.url)
  },
})

export const DELETE = defineRoute({
  input: deleteObjectSchema,
  action: async ({ c, input }) => {
    await deleteObject(input.key)
    return c.json({ ok: true })
  },
})
