import { RuleTester } from 'oxlint/plugins-dev'
import { describe, it } from 'vitest'
import { routeAuthorization, routePrimitives } from './oxlint-plugin.mjs'

RuleTester.describe = describe
RuleTester.it = it

const ruleTester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } })
const routeFile = 'src/routes/example/example.ts'

ruleTester.run('route-authorization', routeAuthorization, {
  valid: [
    {
      name: 'guarded canonical factories and defineRoute',
      code: `import { defineRoute, list, detail, create, update, deleteRoute } from '@southneuhof/sprindle'\ndefineRoute({ authorize: [] }); list({ authorize: [] }); detail({ authorize: [] }); create({ authorize: [] }); update({ authorize: [] }); deleteRoute({ authorize: [] })`,
      filename: routeFile,
    },
    {
      name: 'aliased Sprindle factory',
      code: `import { list as makeList } from '@southneuhof/sprindle'\nmakeList({ authorize: [] })`,
      filename: routeFile,
    },
    {
      name: 'authenticated alone',
      code: `import { defineRoute, authenticated } from '@southneuhof/sprindle'\ndefineRoute({ authorize: [authenticated()] })`,
      filename: routeFile,
    },
    {
      name: 'permission guard alone',
      code: `import { list } from '@southneuhof/sprindle'\nimport { requirePermission } from '../../identity'\nlist({ ...requirePermission('list-example') })`,
      filename: routeFile,
    },
    {
      name: 'public health route',
      code: `import { defineRoute } from '@southneuhof/sprindle'\ndefineRoute({})`,
      filename: 'src/routes/health/+server.ts',
    },
    {
      name: 'public auth route',
      code: `import { defineRoute } from '@southneuhof/sprindle'\ndefineRoute({})`,
      filename: 'src/routes/api/auth/sign-in/email/+server.ts',
    },
    {
      name: 'custom route inherits authentication',
      code: `import { defineRoute } from '@southneuhof/sprindle'\ndefineRoute({ action: () => ({ ok: true }) })`,
      filename: 'src/routes/(authenticated)/me/+server.ts',
    },
  ],
  invalid: [
    {
      name: 'all guarded factories require authorize',
      code: `import { defineRoute, list, detail, create, update, deleteRoute } from '@southneuhof/sprindle'\ndefineRoute({})\nlist({})\ndetail({})\ncreate({})\nupdate({})\ndeleteRoute({})`,
      filename: routeFile,
      errors: [2, 3, 4, 5, 6, 7].map((line) => ({ messageId: 'missingAuthorize', line })),
    },
    {
      name: 'authenticated and permission guard are redundant',
      code: `import { list, authenticated } from '@southneuhof/sprindle'\nimport { requirePermission } from '../../identity'\nlist({ authorize: [authenticated()], ...requirePermission('list-example') })`,
      filename: routeFile,
      errors: [{ messageId: 'redundantAuthenticated', line: 3 }],
    },
    {
      name: 'scoped resource factory still requires authorize',
      code: `import { forScope } from '@southneuhof/sprindle'\nconst { list: makeList } = forScope()\nmakeList({})`,
      filename: 'src/routes/(authenticated)/users/list/+server.ts',
      errors: [{ messageId: 'missingAuthorize', line: 3 }],
    },
    {
      name: 'permission guard before authenticated is also redundant',
      code: `import { list, authenticated } from '@southneuhof/sprindle'\nimport { requirePermission } from '../../identity'\nlist({ ...requirePermission('list-example'), authorize: [authenticated()] })`,
      filename: routeFile,
      errors: [{ messageId: 'redundantAuthenticated', line: 3 }],
    },
  ],
})

ruleTester.run('route-primitives', routePrimitives, {
  valid: [
    {
      name: 'declarative default sort',
      code: `import { defineScope, list } from '@southneuhof/sprindle'\nimport { users } from './users.table'\ndefineScope({ read: { defaultSort: { column: users.name, order: 'asc' } } })\nlist({ before: () => ({}) })`,
      filename: routeFile,
    },
    {
      name: 'list enrich and detail response parsing',
      code: `import { detail, list } from '@southneuhof/sprindle'\nlist({ enrich: (rows) => rows })\ndetail({ authorize: [], after: async (args) => args.response.json() })`,
      filename: routeFile,
    },
    {
      name: 'typed custom response',
      code: `function action(c) { return c.json({ data: [] }) }`,
      filename: routeFile,
    },
    {
      name: 'unrelated list and create functions',
      code: `function list(o) { return o }; function create(o) { return o }\nlist({ before: () => { query.sort ??= 'name' } }); create({})`,
      filename: routeFile,
    },
    {
      name: 'route-looking code outside route files',
      code: `import { list } from '@southneuhof/sprindle'\nlist({ before: () => { query.sort ??= 'name' }, after: (args) => args.response.json() })\nasync function action(c) { return c.req.json() }`,
      filename: 'scripts/example.mjs',
    },
  ],
  invalid: [
    {
      name: 'direct request JSON parsing',
      code: `async function action(c) { return c.req.json() }`,
      filename: routeFile,
      errors: [{ messageId: 'requestJson', line: 1 }],
    },
    {
      name: 'imperative default sort in list before',
      code: `import { list } from '@southneuhof/sprindle'\nlist({ before: () => { query.sort ??= 'name' } })`,
      filename: routeFile,
      errors: [{ messageId: 'imperativeDefaultSort', line: 2 }],
    },
    {
      name: 'list after response parsing',
      code: `import { list as makeList } from '@southneuhof/sprindle'\nmakeList({ after: async (args) => args.response.json() })`,
      filename: routeFile,
      errors: [{ messageId: 'listResponseJson', line: 2 }],
    },
  ],
})
