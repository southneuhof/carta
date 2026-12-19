import { authenticated, forScope } from '@southneuhof/sprindle'
import { requireOrgIdentity } from '../../identity'
import type { ParentScope } from './$types'

const { defineScope } = forScope<ParentScope>()

export default defineScope({
  identity: (args) => requireOrgIdentity(args),
  authorize: authenticated(),
})
