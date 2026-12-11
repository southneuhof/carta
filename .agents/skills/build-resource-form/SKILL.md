---
name: build-resource-form
description: Build or review Carta forms, value conversion, relation sources, and submission.
---

# Build resource forms

Use [DESIGN.md](../../../DESIGN.md#actions-and-forms) for placement, the
[Loom catalog](../../../packages/loom/CATALOG.md) for renderers, and
[web architecture](../../../docs/architecture/web-application-architecture.md) for transport.

## Schema and session

- Use `z.strictObject(...)`, `.strict()`, or `api.bodySchema(method, path)` for every `defineForm`, resource `create`, and resource `update` object schema. Import `z` from `zod/v4`. Loom throws `FORM_SCHEMA_INPUT_UNSUPPORTED` if input accepts unknown keys.
- Put shared fields on `defineResource`. Select ordered fields per operation and set `schema` and `submit`. On update, use `load` and `toDraft` to map the record. Submit receives parsed output and, for updates, record identity. Extend HTTP schemas for controls while keeping parsed output compatible with `ApiBody`.
- Drafts, loaders, defaults, and models use schema input. Transforms may change output keys. Use paired `read`/`write` field bindings for controls that edit multiple keys. Point issues to editable input. Validate business rules on the server as well.
- `FormDraft<TInput>` allows absent or `undefined` unset keys and explicit `null` clears. Schema nullability still applies. `initialData` overrides `initialValue`; use a zero-argument factory for session-time values. Form clones mutable defaults. Use setters with detached read-only snapshots.
- Use a plain field object for static config or `(ctx) => ({ ... })` for the full config from typed context and draft. Put `span`, `visible`, and conditional `required` on the field. Pair conditional requirements with `.superRefine()`. Ordinary requiredness comes from the schema, including preprocessing. Use `props.disabled` and `behavior.derived`.
- Use `sections: [{ title, description?, fields }]` on `defineForm`. Empty hidden sections collapse. Each field declares a `renderer` and the component's flat `props`. Schema metadata supplies neither a renderer nor choices.

## Renderers and relations

- Use `LookupInput` with `renderer: 'lookup'` and `props: { source: { key, operation, scope?, load }, pick, view }`. Use `data` for static choices and `CheckboxGroupInput` for short relation lists.
- Keep IDs and labels separate. Use authorized owner sources, scoped parameters, and current display data from the API. Detail lookup must hydrate selected IDs outside the current page. Distinguish retaining inactive selections from choosing new ones. Lookup access can differ from management access. Server writes check identity, membership, and state.
- Use `DateInput` (`renderer: 'date'`, `props: { withTimePicker: true }` for date-time), `DateRangeInput` (`renderer: 'daterange'`), and `TagInput` (`renderer: 'tag'`). DateInput models a string. Convert it explicitly when needed.
- Use `TableInput` with `mode: 'inline'` for editable row arrays. Pass its table, separate submit-free row form, and `toDraft` mapper. It owns row insert and replacement. Use `kind: 'display'` with `read`, `format`, or `align` for computed columns, or use `#cell:<key>` for a disabled Loom control.
- Import opt-in controls from `@southneuhof/loom/inputs/*`. Register their maps in `FrameworkPlugin` under `renderers.form` and declare the required peer in `apps/web/package.json` (`tinymce`, `@tinymce/tinymce-vue`, `@vuepic/vue-datepicker`, `leaflet`, or `vue3-google-map` as applicable).
- For a custom control use `Form` slot `#input:<key>` with `{ value, setValue, error, disabled, field, controlBindings }`. Bind `controlBindings` to a native or custom focusable control. For a Loom input pass `disabled`, `field.required`, and `error` directly; pass `field.key` as `field` for inline TableInput. Form owns the visible label, error, help, and span. Preserve its bindings and avoid a second message wrapper.
- For reusable inputs, augment `FormRendererComponents` from `@southneuhof/loom/renderers` and register the same key. Preserve the Vue model and accessibility bindings. Keep form and display registries separate.

## Files

- Use Loom `FileInput` or `ImageInput`, or media subpath `CameraInput` and `DrawingCanvas`. Omit mode for canonical `AssetValue` (`null` when empty or an array for multi). Register `adapters.assets` once in `FrameworkPlugin`. Preserve asset identity across reads and writes. In `FileComponent`, `ImagePreview`, and `ImagePreviewMulti`, use either URL props or `asset`/`assets`. Asset previews use the adapter.
- Set `maxSize` in megabytes (MB) for `FileInput` and `ImageInput`.
- Use `mode: 'file'` for local `File` bytes (`File[]` with `multi: true`). Read bytes and build the HTTP payload in `submit`. This mode needs no storage adapter. File limits and API text limits are separate.
- `transform(file, { signal })` returns a `File` in either mode. Both selected and transformed files are validated. A custom asset `upload(file, { destination, signal, onProgress })` returns canonical `AssetValue`. The adapter still owns read and preview. Pending transforms and uploads block submit.

## Submit and dialogs

- Pass a standalone definition with `v-bind` to `Form` or `DialogForm`, or `:form` to standalone `FormView`. Use `defaultTo` or `backTo` set to `false` to disable a destination. Use `beforeSubmit` for page-specific confirmation.
- Use `submit({ run, confirm: { title, message } })` for another action. Preserve permission and invalidation. FormView takes `submitLabel` and `submittingLabel` from the operation or form.
  Its `actions` scope includes `submit`, `reset`, `refresh`, `submitting`,
  `submitPending`, `postWriteError`, `validating`, `dirty`, and `inputPending`.
  Its ref also exposes `draft` and `validate`. The default actions add page navigation.
- Key each `DialogForm` by record. Its trigger owns opening unless another control needs `v-model:open`. It forwards Form props, events, slots, methods, and native attributes. Class and style target the dialog. Rejection preserves draft. Success closes before `submitted`; the event contains the write result.
- Use `validation:error` for invalid local text and emit `undefined` to clear it. Errors cancel active validation and block submit. Save validates the latest settled draft. Repeated clicks share one attempt.
- Keep the write in submit and start extra refresh from `submitted`. Report stale data after failed refresh. Pending results and errors belong to the originating session after navigation or close. Retry refresh without repeating the write.

Use [$api-conventions](../api-conventions/SKILL.md) for server changes and
[$verify-carta-module](../verify-carta-module/SKILL.md) for selected proof.
