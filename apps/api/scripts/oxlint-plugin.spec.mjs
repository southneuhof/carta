import { RuleTester } from 'oxlint/plugins-dev'
import { describe, it } from 'vitest'
import { routeAuthorization, routePrimitives } from './oxlint-plugin.mjs'

RuleTester.describe = describe
RuleTester.it = it
const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } })

const filename = 'src/routes/example/example.ts'
const factories = ['defineRoute', 'list', 'detail', 'create', 'update', 'deleteRoute']
const sprindle = (names) => `import { ${names} } from '@southneuhof/sprindle'`
const factoryCalls = (options) => [sprindle(factories.join(', ')), ...factories.map(name => `${name}(${options})`)].join('\n')
const permission = "import { requirePermission } from '../../identity'"
const missing = (line) => ({ messageId: 'missingAuthorize', line })

tester.run('route-authorization', routeAuthorization, {
  valid: [
    { filename, code: factoryCalls('{ authorize: [] }') },
    { filename, code: `${sprindle('list as makeList')}\nmakeList({ authorize: [] })` },
    { filename, code: `${sprindle('defineRoute, authenticated')}\ndefineRoute({ authorize: [authenticated()] })` },
    { filename, code: `${sprindle('list')}\n${permission}\nlist({ ...requirePermission('list-example') })` },
    ...['health', 'api/auth/sign-in/email', '(authenticated)/me'].map(path => ({
      filename: `src/routes/${path}/+server.ts`,
      code: `${sprindle('defineRoute')}\ndefineRoute({ action: () => ({ ok: true }) })`,
    })),
  ],
  invalid: [
    { filename, code: factoryCalls('{}'), errors: factories.map((_, i) => missing(i + 2)) },
    {
      filename: 'src/routes/(authenticated)/users/list/+server.ts',
      code: `${sprindle('forScope')}\nconst { list: makeList } = forScope()\nmakeList({})`,
      errors: [missing(3)],
    },
    ...['authorize: [authenticated()], ...requirePermission("list-example")', '...requirePermission("list-example"), authorize: [authenticated()]'].map(options => ({
      filename,
      code: `${sprindle('list, authenticated')}\n${permission}\nlist({ ${options} })`,
      errors: [{ messageId: 'redundantAuthenticated', line: 3 }],
    })),
  ],
})

const request = 'async function action(c) { return c.req.json() }'
const sort = "list({ before: () => { query.sort ??= 'name' } })"
const parse = 'makeList({ after: async (args) => args.response.json() })'

tester.run('route-primitives', routePrimitives, {
  valid: [
    { filename, code: `${sprindle('defineScope, list')}\ndefineScope({ read: { defaultSort: { column: users.name, order: 'asc' } } })\nlist({ before: () => ({}) })` },
    { filename, code: `${sprindle('detail, list')}\nlist({ enrich: rows => rows })\ndetail({ authorize: [], after: args => args.response.json() })` },
    { filename, code: 'function action(c) { return c.json({ data: [] }) }' },
    { filename, code: `function list(options) { return options }\n${sort}` },
    { filename: 'scripts/example.mjs', code: `${sprindle('list, list as makeList')}\n${sort}\n${parse}\n${request}` },
  ],
  invalid: [
    { filename, code: request, errors: [{ messageId: 'requestJson', line: 1 }] },
    { filename, code: `${sprindle('list')}\n${sort}`, errors: [{ messageId: 'imperativeDefaultSort', line: 2 }] },
    { filename, code: `${sprindle('list as makeList')}\n${parse}`, errors: [{ messageId: 'listResponseJson', line: 2 }] },
  ],
})
