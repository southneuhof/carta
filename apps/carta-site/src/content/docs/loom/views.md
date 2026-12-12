---
title: "Lists, filters, and details"
description: "Add searchable lists and detail pages that keep filters, sort order, and browser history in sync."
---
A buyer filters the catalog, opens a product, then goes back to compare it with another. Ask your agent to keep the buyer's place.

```text
Use $carta-module-development to connect the Products list
and detail page to the approved resource. Keep search, filters,
and the current page when I return with browser Back.
Show me the results for an empty catalog, a search with
no matches, and a request that fails.
```

## Bind the views

The [resource](/docs/loom/resources/) supplies `list.load`, `list.columns`, `detail.load`, and `detail.fields`. Each route renders a view. For example, the starter's Permissions list page needs only the resource and a title.

```vue
<script setup lang="ts">
import { ListView } from '@southneuhof/loom'
import { permissionResource } from './permissions.resource'
</script>

<template>
	<ListView :resource="permissionResource" title="Permissions" />
</template>
```

For the record page, pass the current route ID to `DetailView`. Keep the ID reactive when the user can switch records on the same page. Use `sections` to group fields. A `#controls` slot adds actions beside the standard ones.

## Add a filter

Suppose a catalog already supports a `category` query parameter with the values `paper` and `ink`. Check that the API declares the filter and applies it before it counts and pages records. Then include the same key in the resource's `list.querySchema`.

```ts
import type { ListFilters } from '@southneuhof/loom'
import { collectionQueryFields } from '@/framework/api'
import { z } from 'zod/v4'

const category = z.enum(['paper', 'ink'])
const querySchema = z.object({
	...collectionQueryFields,
	category: category.optional(),
})
const schema = z.strictObject({ category: category.nullish() })
	.transform(({ category }) => ({ category: category ?? undefined }))

const filters: ListFilters<z.output<typeof querySchema>, z.input<typeof schema>> = {
	schema,
	fields: {
		category: {
			label: 'Category',
			renderer: 'select',
			props: {
				data: [
					{ id: 'paper', name: 'Paper' },
					{ id: 'ink', name: 'Ink' },
				],
			},
		},
	},
	defaults: {},
	queryKeys: ['category'],
	toDraft(query) {
		const result = category.safeParse(query.category)
		return result.success ? { category: result.data } : {}
	},
}
```

Pass `:filters="filters"` to `ListView`. The view owns its URL state by default. `toDraft` reads untrusted URL values. `queryKeys` lists every key the filter can set or clear. Loom manages `page` itself.

The toolbar puts secondary filters in a popover. For a frequent choice, add its key to `inlineKeys` and render a compact control in `#inline-filters`. Both use the same draft.

## Check the result

1. Search for a word that matches products in both categories.
2. Select **Paper**. Check that the rows and total include only paper products.
3. Open a detail page. Use browser **Back** and reload the list. Check the selected category and search text.
4. Clear the category. The search should still apply across both categories.

For a card grid, use `#collection` with the ready records and their `rowActions`. For a hierarchy, use `tree` with nested records and a stable row key. See [custom views](/docs/loom/navigation/) and [exports](/docs/loom/exports/).
