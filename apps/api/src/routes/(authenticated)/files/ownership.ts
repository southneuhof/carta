import { conflict, forbidden, notFound } from '@southneuhof/sprindle'
import { eq } from 'drizzle-orm'
import { getDb, type DbOrTx } from '../../../db'
import type { OrgIdentity } from '../../../identity'
import { storedFiles } from './schema'

export type FileOwnerAuthorizer = (ownerId: string, identity: OrgIdentity) => boolean | Promise<boolean>

const ownerAuthorizers = new Map<string, FileOwnerAuthorizer>()

export function registerFileOwnerAuthorizer(ownerType: string, authorize: FileOwnerAuthorizer) {
  ownerAuthorizers.set(ownerType, authorize)
  return () => {
    if (ownerAuthorizers.get(ownerType) === authorize) ownerAuthorizers.delete(ownerType)
  }
}

export async function attachFile(
  options: { key: string; actorUserId: string; ownerType: string; ownerId: string },
  db: DbOrTx = getDb(),
) {
  const [file] = await db.select().from(storedFiles).where(eq(storedFiles.key, options.key)).limit(1).for('update')
  if (!file) throw notFound('File not found.')
  if (file.status === 'attached') {
    if (file.ownerType === options.ownerType && file.ownerId === options.ownerId) return file
    throw conflict('File is already attached to another record.')
  }
  if (file.uploadedByUserId !== options.actorUserId) {
    throw forbidden('Cannot attach a file uploaded by another user.')
  }
  const [updated] = await db
    .update(storedFiles)
    .set({
      status: 'attached',
      ownerType: options.ownerType,
      ownerId: options.ownerId,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(storedFiles.key, options.key))
    .returning()
  return updated!
}

export async function canReadStoredFile(
  file: typeof storedFiles.$inferSelect,
  identity: OrgIdentity,
): Promise<boolean> {
  if (file.status === 'pending') return file.uploadedByUserId === identity.userId
  if (!file.ownerType || !file.ownerId) return file.uploadedByUserId === identity.userId
  const authorizer = ownerAuthorizers.get(file.ownerType)
  return authorizer ? Boolean(await authorizer(file.ownerId, identity)) : true
}
