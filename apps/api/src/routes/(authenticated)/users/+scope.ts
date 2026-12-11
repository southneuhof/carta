import { defineScope } from '@southneuhof/sprindle'
import { storedAssetModel } from '../../../storage/assets'
import { user } from './users.entity'
import { userSelectSchema } from './schema'
import { users } from './users.table'

export default defineScope({
  entity: user,
  read: { searchColumns: [users.name, users.email], defaultSort: { column: users.name, order: 'asc' } },
  enrich: storedAssetModel(userSelectSchema),
})
