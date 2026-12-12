---
title: "Lookups and child rows"
description: "Design an order form that selects existing products and saves its line items with the order."
---
An order line refers to an existing product. The order owns the line and its quantity. Ask your agent to record that distinction before it chooses an input.

```text
Use $carta-module-design to draft an Orders module that
uses the existing Products catalog. Select products by name
and SKU. Require a positive whole quantity for every line.
Save the order and its lines together. If a line fails,
keep the draft and show the error on that line.
Describe what happens if a product becomes unavailable
before save. Stop for review.
```

Decide whether editors can keep an unavailable product on an existing order. Include that decision in the approved design. Then ask `$carta-module-development` to implement the design with `$build-resource-form`.

## Select an existing record

For a short fixed list, use a `select` field with `props.data`. For a searchable catalog, use `lookup`. Its source loads authorized results as the user searches or changes pages.

| Lookup option | Purpose in an order line |
|---|---|
| `source.key` and `source.operation` | Identify the catalog and the selection operation for caching. |
| `source.scope` | Include values that change the choices, such as the warehouse ID. |
| `source.load` | Load the matching page and its metadata. |
| `table.columns` | Show SKU and name so the editor can distinguish similar products. |
| `pick` and `view` | Use `id` for the saved key and `name` for the visible selection. |
| `loadDetail` | Resolve a single saved ID even when the product is outside the current results. |

A single lookup writes the selected ID. A lookup with `multi: true` writes records. If the API accepts an array of IDs, convert the records when the form schema parses the draft. Check the selected products and their availability again on the server.

## Edit the child rows

Use Loom's `table` renderer for the order's `lines` array. For compact rows, use inline mode. The following example assumes that the module supplies `productLookup` with the options above. Each new row starts with no selection and one unit.

```ts
const linesInput = {
	renderer: 'table',
	props: {
		mode: 'inline',
		createRow: () => ({ productId: null, quantity: 1 }),
		fields: {
			productId: {
				label: 'Product',
				renderer: 'lookup',
				props: productLookup,
			},
			quantity: { label: 'Quantity', renderer: 'number' },
		},
	},
} as const
```

The [parent form](/docs/loom/forms/) validates the array and submits the order. An issue at `['lines', 1, 'quantity']` identifies the second row. If a line needs a larger editor, use dialog mode with `table`, a row `form` without its own submit operation, and `toDraft`. The dialog updates the parent draft.

## Check the full order

1. Choose a product from the second page of results. Save the order and reopen it. The label should appear without another search.
2. Add a second line with a quantity of zero. The error should identify that quantity. Correct it and save.
3. Ask the agent to show the database result when one line fails on the server. The order must have no partial changes.
4. Change a product's availability between selection and save. Compare the result with the rule you approved.
