import { RuleTester } from 'oxlint/plugins-dev'
import { describe, it } from 'vitest'
import { routeAuthorization, routePrimitives } from './oxlint-plugin.mjs'

RuleTester.describe = describe
RuleTester.it = it
const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } })
const filename = 'src/routes/example/example.ts'
const sprindle = (names) => `import { ${names} } from '@southneuhof/sprindle'`
const permission = "import { requirePermission } from '../../identity'"

tester.run('route-authorization', routeAuthorization, {
  valid: [
    { filename, code: `${sprindle('list as makeList')}\nmakeList({ authorize: [] })` },
    { filename, code: `${sprindle('list')}\n${permission}\nlist({ ...requirePermission('list-example') })` },
    { filename, code: `${sprindle('detail')}\nimport { requireAnyPermission } from '../../identity'\ndetail({ ...requireAnyPermission('detail-example', 'update-example') })` },
    { filename, code: `${sprindle('list')}\nimport { requireLookup } from '../../identity'\nlist({ ...requireLookup() })` },
    { filename, code: `${sprindle('list')}\nimport { requireProjectPermission } from '../../identity'\nlist({ ...requireProjectPermission('list-reports') })` },
    { filename: 'src/routes/(authenticated)/me/+server.ts', code: `${sprindle('defineRoute')}\ndefineRoute({ action: () => ({ ok: true }) })` },
  ],
  invalid: [
    { filename: 'src/routes/(authenticated)/users/list/+server.ts', code: `${sprindle('forScope')}\nconst { list: makeList } = forScope()\nmakeList({})`, errors: [{ messageId: 'missingAuthorize', line: 3 }] },
    { filename, code: `${sprindle('list, authenticated')}\n${permission}\nlist({ authorize: [authenticated()], ...requirePermission("list-example") })`, errors: [{ messageId: 'redundantAuthenticated', line: 3 }] },
  ],
})

tester.run('route-primitives', routePrimitives, {
  valid: [
    { filename, code: `${sprindle('list')}\nlist({ enrich: rows => rows })` },
    { filename: 'scripts/example.mjs', code: `${sprindle('list')}\nlist({ before: () => { query.sort ??= 'name' } })` },
    ...['(authenticated)/users/export', '(authenticated)/users/status/[id]', 'public/alarms', '(authenticated)/me', 'api/setup'].map(path => ({
      filename: `src/routes/${path}/+server.ts`,
      code: `${sprindle('defineRoute')}\ndefineRoute({ action: () => ({ ok: true }) })`,
    })),
  ],
  invalid: [
    { filename, code: 'async function action(c) { return c.req.json() }', errors: [{ messageId: 'requestJson', line: 1 }] },
    { filename, code: `${sprindle('list')}\nlist({ before: () => { query.sort ??= 'name' } })`, errors: [{ messageId: 'imperativeDefaultSort', line: 2 }] },
    { filename, code: `${sprindle('list as makeList')}\nmakeList({ after: async (args) => args.response.json() })`, errors: [{ messageId: 'listResponseJson', line: 2 }] },
    ...[
      ['list', 'list'],
      ['detail/[id]', 'detail'],
      ['create', 'create'],
      ['update/[id]', 'update'],
      ['delete/[id]', 'deleteRoute'],
    ].map(([path, factory]) => ({
      filename: `src/routes/(authenticated)/users/${path}/+server.ts`,
      code: `${sprindle('forScope')}\nconst { defineRoute: makeRoute } = forScope()\nmakeRoute({ action: () => ({ ok: true }) })`,
      errors: [{ messageId: 'canonicalCrudFactory', line: 3, data: { factory } }],
    })),
  ],
})
