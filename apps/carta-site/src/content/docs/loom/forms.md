---
title: "Forms and validation"
description: "Define what users can edit, map records to drafts, and handle validation and save failures."
---
The [Products tutorial](/docs/products/) uses a unique SKU. An editor can fix a duplicate SKU without losing the product name. Start by telling your agent what that interaction should do.

```text
Use $carta-module-development and $build-resource-form
for the approved Products create and edit pages.
Show a duplicate SKU error beside the SKU input.
Keep the entered name and let me correct the SKU.
Check that editing a product without changing its SKU works.
```

## Choose the form

| Task | Loom component |
|---|---|
| Create a record on its own page | `FormView` with `mode="create"` |
| Edit a record by ID | `FormView` with `mode="edit"` and `:id` |
| Change a few values without leaving a page | `DialogForm` keyed by record ID |
| Edit a draft inside an existing layout | `Form` bound to a `defineForm` definition |

Define shared labels and inputs on the [resource](/docs/loom/resources/). Select the editable fields separately for `create` and `update`. A read-only value on a detail page can stay out of both forms.

## Trace a change

The starter's optional Users template lets an editor change a name and status. This excerpt shows its `update` operation in `apps/web/src/routes/(authenticated)/settings/users/users.resource.ts`. The route supplies the ID separately from the form body.

```ts
update: {
	...userRoutes.update,
	schema: userUpdateFormSchema,
	fields: ['name', 'statusCode'],
	load: loadDetail,
	toDraft: ({ name, statusCode }) => ({ name, statusCode }),
	submit: (body: z.output<typeof userUpdateFormSchema>, { id }) =>
		api.call('PATCH', '/users/update/{id}', {
			params: { path: { id } },
			body,
		}),
},
```

1. `load` fetches the original record. `toDraft` selects the values the editor can change.
2. The form uses schema **input** for the draft. Use `api.bodySchema(method, path)` for the API body or a strict Zod object for a custom draft.
3. A transform can convert a selection to an ID or trim text. `submit` receives the parsed **output**. Check it against `ApiBody<Method, Path>`.
4. The server enforces the business rule. For a duplicate SKU, return a field issue with `path: ['sku']` if the editable key is `sku`.

## Choose inputs

Use `text` for SKUs to preserve leading zeroes. Use `number` for quantities, `switch` for a boolean, and `date` for a date string. A field can set `initialValue` with a factory for each new draft. A loaded value in `initialData` takes precedence.

If a field becomes mandatory after another choice, pair conditional `required` with a schema check such as `.superRefine()`. Attach the issue to the field the user can fix. See [related records](/docs/loom/relationships/) for lookups and [file inputs](/docs/loom/files/) for uploads.

## Check the save outcome

Ask the agent to show what the API stored after a corrected submission. If a write succeeded but refresh failed, retry the refresh. If the connection failed before the client could confirm the write, check the saved record before attempting another write.
