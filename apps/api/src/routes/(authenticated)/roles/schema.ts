import { z } from 'zod/v4'

export const roleSelectSchema = z.object({
  id: z.string(),
  roleCode: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  active: z.boolean(),
  createdByUserId: z.string().nullable(),
  updatedByUserId: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const roleCreateSchema = roleSelectSchema.pick({ roleCode: true, name: true, description: true, active: true }).partial({ description: true, active: true })
export const roleUpdateSchema = roleCreateSchema.partial()
