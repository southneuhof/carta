import { pathToFileURL } from 'node:url'
import { closeDb } from '../src/db'
import { assertConnectedE2eTarget } from './e2e-target'
import { seedDatabase } from './seed'

export async function seedE2e() {
  await assertConnectedE2eTarget()
  await seedDatabase()
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await seedE2e().finally(closeDb)
  console.log('E2E seed complete.')
}
