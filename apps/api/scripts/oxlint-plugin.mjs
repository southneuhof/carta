const routeFactories = new Set(['defineRoute', 'list', 'detail', 'create', 'update', 'deleteRoute'])
const norm = (f) => String(f).replaceAll('\\', '/')
const isRoute = (f) => /(?:^|\/)src\/routes\//.test(norm(f))
const isPublic = (p) => /\/routes\/(?:health|openapi\.json|api\/auth\/.+)\/\+server\.ts$/.test(p)
const propName = (n) => !n || n.computed ? undefined : n.key.type === 'Identifier' ? n.key.name : n.key.type === 'Literal' && typeof n.key.value === 'string' ? n.key.value : undefined
const isCall = (n, names) => n?.type === 'CallExpression' && n.callee.type === 'Identifier' && names.has(n.callee.name)
const isSprindle = (s) => s === '@southneuhof/sprindle'
const [defineSet, scopeSet, authSet, listSet, permSet] = ['defineRoute', 'forScope', 'authenticated', 'list', 'requirePermission'].map((n) => new Set([n]))

function collectImports(node, match, names, target) {
  if (!match(node.source.value)) return
  for (const s of node.specifiers) {
    if (s.type !== 'ImportSpecifier') continue
    const imp = s.imported.type === 'Identifier' ? s.imported.name : typeof s.imported.value === 'string' ? s.imported.value : undefined
    if (imp && names.has(imp)) target.add(s.local.name)
  }
}

function collectScoped(node, scopes, names, target) {
  if (node.id.type !== 'ObjectPattern' || !isCall(node.init, scopes)) return
  for (const p of node.id.properties) {
    if (p.type === 'Property' && names.has(propName(p)) && p.value.type === 'Identifier') target.add(p.value.name)
  }
}

function inListOpt(node, opt, listNames) {
  for (let cur = node.parent; cur; cur = cur.parent) {
    if (cur.type === 'Property' && propName(cur) === opt && cur.parent?.type === 'ObjectExpression' && cur.parent.parent?.type === 'CallExpression' && cur.parent.parent.arguments[0] === cur.parent && isCall(cur.parent.parent, listNames)) return true
  }
  return false
}

const isMemberCall = (n, inner, outer) => n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && n.callee.property.type === 'Identifier' && n.callee.property.name === inner && n.callee.object.type === 'MemberExpression' && !n.callee.object.computed && n.callee.object.property.type === 'Identifier' && n.callee.object.property.name === outer

export const routeAuthorization = {
  meta: {
    type: 'problem', schema: [],
    messages: {
      missingAuthorize: 'Route factories must declare authorize.',
      redundantAuthenticated: 'Permission guards already authenticate; remove authenticated().',
    },
  },
  create(context) {
    const [routes, custom, scopes, authed, perms] = Array.from({ length: 5 }, () => new Set())
    return {
      ImportDeclaration(n) {
        collectImports(n, isSprindle, routeFactories, routes)
        collectImports(n, isSprindle, defineSet, custom)
        collectImports(n, isSprindle, scopeSet, scopes)
        collectImports(n, isSprindle, authSet, authed)
        collectImports(n, (s) => s.endsWith('/identity'), permSet, perms)
      },
      VariableDeclarator(n) { collectScoped(n, scopes, routeFactories, routes); collectScoped(n, scopes, defineSet, custom) },
      CallExpression(n) {
        const path = norm(context.getFilename())
        if (path.endsWith('.spec.ts') || isPublic(path) || !isCall(n, routes)) return
        const opts = n.arguments[0]?.type === 'ObjectExpression' ? n.arguments[0] : undefined
        const authorize = opts?.properties.find((p) => p.type === 'Property' && propName(p) === 'authorize')
        const permission = opts?.properties.some((p) => p.type === 'SpreadElement' && isCall(p.argument, perms))
        if (!authorize) {
          if (!permission && !(isCall(n, custom) && path.includes('/routes/(authenticated)/'))) context.report({ node: n, messageId: 'missingAuthorize' })
          return
        }
        const authCall = authorize.value.type === 'ArrayExpression' ? authorize.value.elements.find((e) => isCall(e, authed)) : undefined
        if (authCall && permission) context.report({ node: authCall, messageId: 'redundantAuthenticated' })
      },
    }
  },
}

export const routePrimitives = {
  meta: {
    type: 'problem', schema: [],
    messages: {
      requestJson: 'Declare the JSON schema in the route input.',
      imperativeDefaultSort: 'Declare the default sort in the scope read options.',
      listResponseJson: 'Use list({ enrich }) instead of parsing args.response.json() in a list after hook.',
    },
  },
  create(context) {
    const [lists, scopes] = [new Set(), new Set()]
    return {
      ImportDeclaration(n) { collectImports(n, isSprindle, listSet, lists); collectImports(n, isSprindle, scopeSet, scopes) },
      VariableDeclarator(n) { collectScoped(n, scopes, listSet, lists) },
      CallExpression(n) {
        if (!isRoute(context.getFilename())) return
        if (isMemberCall(n, 'json', 'req')) context.report({ node: n, messageId: 'requestJson' })
        if (isMemberCall(n, 'json', 'response') && inListOpt(n, 'after', lists)) context.report({ node: n, messageId: 'listResponseJson' })
      },
      AssignmentExpression(n) {
        const l = n.left
        if (isRoute(context.getFilename()) && n.operator === '??=' && l.type === 'MemberExpression' && !l.computed && l.object.type === 'Identifier' && l.object.name === 'query' && l.property.type === 'Identifier' && l.property.name === 'sort' && inListOpt(n, 'before', lists)) {
          context.report({ node: n, messageId: 'imperativeDefaultSort' })
        }
      },
    }
  },
}

export default { meta: { name: 'carta' }, rules: { 'route-authorization': routeAuthorization, 'route-primitives': routePrimitives } }
