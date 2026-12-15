import { boolean, pgTable, text } from 'drizzle-orm/pg-core'
import { auditFields } from '../users/users.table'

export const permissions = pgTable('permissions', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  permissionCode: text('permission_code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  active: boolean('active').notNull().default(true),
  ...auditFields,
})
