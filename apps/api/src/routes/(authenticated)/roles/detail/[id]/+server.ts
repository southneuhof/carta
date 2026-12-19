import { detail } from '@southneuhof/sprindle'
import { requireAnyPermission } from '../../../../../identity'

export const GET = detail({ ...requireAnyPermission('detail-roles', 'update-roles') })
