# Loom resource architecture

Use the [Loom catalog](../../packages/loom/CATALOG.md) for public exports and
[web architecture](../architecture/web-application-architecture.md) for app integration.

## Direct module authoring

`defineResource` binds a stable key, identity, shared fields, and operations.
Each operation selects fields and declares access and route targets.
Standalone surfaces use `defineTable`, `defineDetail`, or `defineForm`.
Use a `source` for shared reads.

## Schemas and value ownership

Forms own editable input and give parsed output to `submit`. Use `toDraft` to
map loaded records. Direct controls edit one schema key. Paired `read` and
`write` bindings can edit several. Report issues on editable paths.

### Submission

Validate the current draft before a write. `beforeSubmit` can cancel. A second
action can call `submit({ run, confirm })` and must preserve access and refresh.
Retry failed refresh or navigation after success without repeating the write.

## Cache ownership

Install one `FrameworkPlugin` runtime. A source declares `key` and `load`,
with optional `operation`, `scope`, and `querySchema`. Partition identity-sensitive
reads by principal. Writes invalidate their own resource and declared
`invalidates` keys. Commands use `withContext({ record })` and `can(...)`.

## Collections

Loom accepts `{ data, meta? }`. Paged HTTP reads supply `page`, `pageSize`, and
`total` in `meta`. A local source can return only `data`.

### 7.2 Filters

One filter session owns schema, fields, defaults, `queryKeys`, and `toDraft`.
A valid change resets paging and preserves unowned keys. Invalid input keeps
the previous query. A parent replaces `query` on `update:query`; omission
lets the list own its query namespace.

### Lookup, option, and location inputs

Use `source` for loader-backed choices, `scope` for query parameters, and
`data` for static choices. Set `pick` for stored IDs and `view` for labels.
Check control types for hydration and field dependencies.

Run `pnpm test:surface-architecture` for compiler and dependency rules. Run
Loom and web type checks for resource or component contract changes.
