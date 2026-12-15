import { randomUUID } from 'node:crypto'
import { defineRoute } from '@southneuhof/sprindle'
import { z } from 'zod/v4'
import { createPresignedUpload } from '../../../../storage/s3'
import { storedAsset } from '../../../../storage/assets'
import { storedAssetSchema } from '../../../../schema'

export const POST = defineRoute({
  input: z.object({
    filename: z.string().trim().min(1).max(255),
    contentType: z.string().trim().min(1).max(127).regex(/^[^/\s]+\/[^/\s]+$/),
    size: z.number().int().positive().max(25 * 1024 * 1024),
  }),
  response: z.object({
    data: z.object({
      uploadUrl: z.string().url(),
      asset: storedAssetSchema,
      method: z.literal('PUT'),
      headers: z.object({ 'Content-Type': z.string() }),
      expiresIn: z.number().int().positive(),
    }),
  }),
  action: async ({ input: { filename, contentType, size } }) => {
    const ext = filename.match(/\.([a-zA-Z0-9]{1,16})$/)?.[1]?.toLowerCase()
    const key = `uploads/${randomUUID()}${ext ? `.${ext}` : ''}`
    const signed = await createPresignedUpload({ key, contentType })
    return {
      data: {
        uploadUrl: signed.url,
        asset: storedAsset(key, { size, metadata: { contentType } }),
        method: 'PUT' as const,
        headers: { 'Content-Type': contentType },
        expiresIn: signed.expiresIn,
      },
    }
  },
})
