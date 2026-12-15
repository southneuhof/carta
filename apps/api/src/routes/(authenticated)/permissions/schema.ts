import { createSelectSchema } from 'drizzle-orm/zod'
import { permissions } from './permissions.table'

export const permissionSelectSchema = createSelectSchema(permissions).pick({
  id: true, permissionCode: true, name: true, description: true, active: true,
  createdByUserId: true, updatedByUserId: true, createdAt: true, updatedAt: true,
})
