import { createSelectSchema } from 'drizzle-orm/zod'
import { z } from 'zod/v4'
import { roles } from './roles.table'
import { permissionSelectSchema } from '../permissions/schema'

export const roleSelectSchema = createSelectSchema(roles).pick({
  id: true, roleCode: true, name: true, description: true, active: true,
  createdByUserId: true, updatedByUserId: true, createdAt: true, updatedAt: true,
})

export const roleCreateSchema = roleSelectSchema.pick({ roleCode: true, name: true, description: true, active: true }).partial({ description: true, active: true })
export const roleUpdateSchema = roleCreateSchema.partial()

export const rolePermissionSchema = permissionSelectSchema.pick({ id: true, permissionCode: true, name: true, description: true })
  .extend({ assigned: z.boolean() })
