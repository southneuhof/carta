# Loom resource architecture

The [web architecture](../architecture/web-application-architecture.md) owns
application integration. This guide describes resource and surface behavior.
Use the [Loom catalog](../../packages/loom/CATALOG.md) to find public exports.

## Direct module authoring

Use `defineResource` to declare a resource with a key, an identity function, and
the operations the application needs. Declare each operation's permission and
route target. Use the shared `fields` map for labels, display configuration,
and inputs. Select or override those fields in `list.columns`,
`detail.fields`, `create.fields`, and `update.fields`. The
[users resource](../../apps/web/src/routes/%28authenticated%29/settings/users/users.resource.ts)
shows all four declarations.

```vue
<ListView :resource="users" />
<DetailView :resource="users" :id="id" />
<FormView :resource="users" mode="create" />
<FormView :resource="users" mode="edit" :id="id" />
```

Use `defineTable`, `defineDetail`, and `defineForm` for standalone surfaces.
Pass their props to the corresponding component. Use a `source` for shared
reads. See [the Loom examples](../../packages/loom/README.md#executable-examples).

## 4. Schemas and value ownership

The web client builds request and response schemas from OpenAPI 3.1. Loom
accepts plain operation schemas. `Form` stores the editable input shape and
passes parsed output to `submit`. `toDraft` maps a loaded record to input
values when they differ. See [Forms](../ui/forms.md).

### Field bindings

Use the schema key for a control that edits one property. Use a field's paired
`read` and `write` bindings when a single control edits multiple properties.
Give validation issues paths that identify the editable fields.

### 5.2 Submission

On submit, Loom validates the current draft and passes parsed output to the
write callback. `beforeSubmit` can cancel the write. For a second form action,
use `submit({ run, confirm })` and preserve the resource's access and refresh
behavior in the replacement callback. After a successful write, a failed
refresh or navigation can be retried without another write.

### 5.3 Slots and accessibility

Bind the slot's `controlBindings` to the focusable control. Use the slot's
`setValue` and `setError` methods to update the form. Loom owns label, error,
and disabled state. See [custom fields](../../.agents/skills/build-resource-form/references/custom-field-contract.md).

### 6.1 Declaration and result

Install one `FrameworkPlugin` runtime. For custom actions, call
`useResource(resource)` in setup. Use `command.withContext({ record })`
for row policy. Use `command.can(...)` before `command.run(...)`. A write
invalidates its own resource. Set `invalidates` for other affected resources.

A source declares `key` and `load` with optional `operation`, `scope`, and
`querySchema`. Use its stable key to share cache ownership. Partition reads by
the current principal when records depend on identity. The server owns
authorization.

## Collections

Use `page`, `pageSize`, `search`, `sort`, and `order`. A collection result
has `data` and optional `meta` in Loom. A paged HTTP collection returns
`meta` with `page`, `pageSize`, and `total`. A standalone or local source
can return only `data`.

### 7.2 Filters

`ListView` owns one filter session. Declare a field map, schema, `queryKeys`,
and `toDraft`. Include every key the form sets or clears. `ListView` resets
`page` to 1 after a valid change. It preserves other query values and keeps
the previous query after invalid input.

Use `field(key)` in the filter slot for inline controls. To control a list
from its parent, pass `query` and replace it on `update:query`. If the parent
omits `query`, the list can own its namespaced route query. See
[Collections](../ui/collections.md).

### 7.4 Lookup, option, and location inputs

Keep selection IDs separate from labels. Give the control a `source` with a
loader and set `pick` and `view` for ID and label fields. Use `scope` for
request parameters in a source. Use `data` for static choices. Check current
control types for hydration of selected IDs and dependencies between fields.

## Verification

Run `pnpm test:surface-architecture` for the dependency and compiler rules.
Run Loom and web type checks when a resource or component contract changes.
Use [$verify-carta-module](../../.agents/skills/verify-carta-module/SKILL.md)
to select application proof. Read the
[historical architecture snapshot](history/architecture-before-current-guide.md)
for migration history.
