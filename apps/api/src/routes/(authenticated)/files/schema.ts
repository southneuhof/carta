import { sql } from 'drizzle-orm'
import { check, index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { users } from '../users/schema'

export type StoredFileStatus = 'pending' | 'attached'

export const storedFiles = pgTable('stored_files', {
  key: text('key').primaryKey(),
  uploadedByUserId: text('uploaded_by_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('pending').$type<StoredFileStatus>(),
  ownerType: text('owner_type'),
  ownerId: text('owner_id'),
  mimeType: text('mime_type').notNull(),
  size: integer('size').notNull(),
  createdAt: timestamp('created_at', { mode: 'string' }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'string' }).notNull().defaultNow(),
}, (table) => [
  check('stored_files_status_check', sql`${table.status} in ('pending', 'attached')`),
  index('stored_files_owner_idx').on(table.ownerType, table.ownerId),
  index('stored_files_uploader_idx').on(table.uploadedByUserId),
])
