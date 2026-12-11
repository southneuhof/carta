# Web application architecture

## API schema boundary

`apps/web` uses the [Carta HTTP wire protocol](carta-wire-protocol.md).
[carta.api.json](../../apps/web/carta.api.json) selects the OpenAPI 3.1 source.
`api:sync` generates TypeScript paths, body and record schemas, and permission
metadata in `src/api`. Change the contract at its backend source and regenerate
the web files.

Use the [app API client](../../apps/web/src/framework/api/index.ts) from
`@/framework/api`.

| Work | API |
|---|---|
| Load a collection or record | `api.collection(path)` or `api.record(path)` |
| Call a typed operation | `api.call(method, path, options)` |
| Run a custom write that may leave the result uncertain | `api.mutate(method, path)(options)` |
| Build a form parser from a request body | `api.bodySchema(method, path)` |
| Get a record parser or infer its type | `api.recordSchema(path)` |
| Read the permission for an operation | `api.permission(method, path)` |

Use `ApiBody<Method, Path>` to check the submitted shape when a local form
schema changes controls or value conversion. Keep app code and generated clients
in the web workspace. The web app communicates with its backend over HTTP.

## Route ownership

File routes own page URLs, layout, navigation, and workflow state. Use
[the routing guide](file-routing.md) for route names, parent routes, and Back
targets. Declare standard operation targets and permissions in
[routeAccess.ts](../../apps/web/src/framework/routeAccess.ts). Read permission
codes from OpenAPI. Use the paths and method of the actual protected operation.
The auth adapter loads `/me` to build the current user's permission set.

## Resource declarations

Start with the [users resource](../../apps/web/src/routes/%28authenticated%29/settings/users/users.resource.ts).
Use one plain `defineResource` declaration. Set `key` and `identity`. Set
shared labels, display configuration, and input configuration in `fields`.
Each operation selects the keys and can override their presentation.

- `list` declares `load`, `columns`, and optional `querySchema`. Extend
  `collectionQueryFields` with operation filters and the accepted `sort` keys.
  Send `page`, `pageSize`, `search`, `sort`, and `order` as declared.
- `detail` declares `load` and `fields`. Use `sections` to group related
  fields.
- `create` and `update` declare `schema`, `fields`, and `submit`. On update,
  add `load` and use `toDraft` when the editable shape differs from the record.
- `delete.run` receives the selected record. Use its identity in the request.
  Use `actions` for custom commands and explicit read sources.

Pass the resource directly to the standard page views.

```vue
<ListView :resource="users" title="Users" />
<DetailView :resource="users" :id="id" />
<FormView :resource="users" mode="create" />
<FormView :resource="users" mode="edit" :id="id" />
```

For a custom surface, choose the Loom primitive and pass its explicit props
with a `source` where it loads data. See the
[Loom resource guide](../resource_system_overhaul/ARCHITECTURE.md) and
[UI conventions](../ui/README.md).

## Access and refresh

Set up the resource runtime once with `FrameworkPlugin`. Give loaders
canonical resource and operation keys so reads and writes share cache
ownership. Declare `invalidates` when a write affects related resources.
For a row command, apply `withContext({ record })` and use `command.can(...)`
with the server's `allowedOperations`. The server enforces all access.

Use [$verify-carta-module](../../.agents/skills/verify-carta-module/SKILL.md)
to select proof for changed application behavior.
