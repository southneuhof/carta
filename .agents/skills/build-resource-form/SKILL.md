---
name: build-resource-form
description: Build or review Carta forms, value conversion, relation sources, and submission.
---

# Build resource forms

Read [DESIGN.md](../../../DESIGN.md) for layout and search the [Loom catalog](../../../packages/loom/CATALOG.md) for input exports.
Use the public control definitions for renderer props. Use the [form guide](../../../docs/ui/forms.md)
when you need detailed control composition, and consult
[ARCHITECTURE.md](../../../docs/resource_system_overhaul/ARCHITECTURE.md#4-schemas-and-value-ownership)
only when debugging edge-case schema draft/output behavior. Reuse labels by
business meaning and schema subsets by matching input/output contracts.

Set the resource operation's `schema`, `fields`, and `submit`. Use
`api.bodySchema` for HTTP request values. Put shared input configuration in
the resource's `fields`. On update, set `load` and use `toDraft` when needed.
Use [custom fields](references/custom-field-contract.md) for controls that
need a custom interaction.

Import opt-in inputs from their `@southneuhof/loom/inputs/*` subpaths. Add its renderer map to
`FrameworkPlugin` under `renderers.form` when you use its keys in a form, and
declare its optional peer dependency (`tinymce`, `@tinymce/tinymce-vue`,
`@vuepic/vue-datepicker`, `leaflet`, or `vue3-google-map`) in
`apps/web/package.json`.

Use a plain field object for static input. Use a field function when the full
configuration depends on typed Form context or the read-only draft. Return the
whole field configuration. Put visibility, span, and conditional `required`
(when a `.superRefine()` rule makes an optional schema field dynamically
required) on the field; ordinary requiredness is inferred from the schema,
including `z.preprocess(...)` wrappers. Group multi-group forms with `sections`
on `defineForm` (`{ title, description?, fields }[]`), which collapses empty
hidden sections automatically. Put authored disabled state in the input props.
Only `behavior.derived` remains for values computed from the draft. Inside
`TableInput` inline rows, use `kind: 'display'` (`read`, `format`, `align`) for
read-only or computed columns and format derived totals consistently.

For file selection, imports, or preprocessing, use `FileInput` or
`ImageInput` from Loom. Import `CameraInput` and `DrawingCanvas` from
`@southneuhof/loom/inputs/media`. Omitted mode keeps stored
`AssetValue` behavior. Set `mode: 'file'` for local bytes and build the
endpoint payload in the application action. Read the
[local file guide](../../../docs/ui/forms.md#local-files) for draft and wire values.
For preprocessing before upload or local use, or a custom asset transport,
read [file transforms and uploads](../../../docs/ui/forms.md#file-transforms-and-uploads).
Choose mode independently of the transform. Check these contracts before
creating a custom file control.

For relations, use authorized owner sources with display labels. Read the
[web/API connection](references/backend-form-contract.md) when changing that
boundary. Give the input a `source` with `key` and `load`. Pass `pick` and
`view` for the saved ID and displayed label. Use `scope` for request
parameters that change the choices. For hydration and dependencies, read the
[input source contract](../../../docs/resource_system_overhaul/ARCHITECTURE.md#74-lookup-option-and-location-inputs).

For a second submit action or confirmation, use the form's
[submission options](../../../docs/resource_system_overhaul/ARCHITECTURE.md#52-submission).
Preserve access and invalidation when you replace the write callback.
