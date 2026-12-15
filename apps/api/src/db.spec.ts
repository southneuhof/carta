import { sql } from 'drizzle-orm'
import { Client, type PoolClient } from 'pg'
import { expect, it, vi } from 'vitest'
import { closeDb, getDb } from './db'

it('releases the client after a failed BEGIN and keeps the pool available', async () => {
  const db = getDb()
  const pool = db.$client
  const checkedOut = new Set<PoolClient>()
  pool.on('acquire', (c) => checkedOut.add(c)).on('release', (_e, c) => checkedOut.delete(c))
  const query = vi.spyOn(Client.prototype, 'query')
  try {
    for (let i = 0; i < 6; i++) {
      query.mockRejectedValueOnce(new Error('Injected BEGIN failure'))
      await expect(db.transaction(async () => { throw new Error('The transaction body ran') })).rejects.toThrow(/begin/i)
      expect(checkedOut.size).toBe(0)
    }
    expect(pool.totalCount).toBe(0)
    expect((await db.execute(sql`select 1 as value`)).rows).toEqual([{ value: 1 }])
  } finally {
    query.mockRestore()
    for (const c of checkedOut) c.release()
    await closeDb()
  }
})
