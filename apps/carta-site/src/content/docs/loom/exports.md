---
title: "Print and Excel exports"
description: "Export a filtered Loom list or use Spool to print a custom Vue report and download an XLSX workbook."
---
Decide which rows belong in the export. A filtered product catalog can span several pages. A hand-picked packing list might include only the selected rows.

```text
Use $carta-module-development to review the approved
Products export. Include every matching row in the current
sort order. Keep hidden columns out of the report.
Show a print preview and an Excel workbook. Check a product
code with leading zeroes and a filter that spans two pages.
```

## Export a Loom list

Loom enables list exports by default. The standard export collects every page for the active query and uses the visible columns. It offers XLSX and PDF in landscape orientation. Use `exports: { list: false }` on the resource or `:export="false"` on `ListView` to disable it. Detail pages need an explicit `exports.detail` configuration or an `export` prop.

Set `exports: productExports` on the resource to name the worksheet and enable printing on the detail page.

```ts
const productExports = {
	list: {
		sheetName: 'Products',
		formats: ['xlsx', 'pdf'],
		orientation: 'landscape',
	},
	detail: { formats: ['pdf'], orientation: 'portrait' },
} as const
```

If the report uses a different source, ask the agent to check its `sourceGuard` and the server's access rules. For a custom download, use `exports.list.downloads`. Its `run` function receives the active query and an abort signal.

## Print a custom report with Spool

For a report independent of a resource, declare `@southneuhof/spool` as a direct `workspace:^` dependency of the app. The following Vue component receives the authorized rows after loading finishes. It exports the table inside the report element. Both actions sit outside it.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '@southneuhof/loom-m3-vue'
import { usePrint, useXlsx, XlsxCell } from '@southneuhof/spool/vue'

defineProps<{ rows: { sku: string; quantity: number }[] }>()
const report = ref<HTMLElement | null>(null)
const { print, state } = usePrint({ target: report })
const { download, pending } = useXlsx({
	target: report,
	filename: 'packing-list.xlsx',
})
const error = ref('')

async function run(action: () => Promise<void>) {
	error.value = ''
	try {
		await action()
	} catch {
		error.value = 'Could not export the packing list.'
	}
}
</script>

<template>
	<section ref="report">
		<h2>Packing list</h2>
		<table>
			<thead><tr><th>SKU</th><th>Quantity</th></tr></thead>
			<tbody>
				<tr v-for="row in rows" :key="row.sku">
					<XlsxCell :value="row.sku" />
					<XlsxCell :value="row.quantity" number-format="#,##0" />
				</tr>
			</tbody>
		</table>
	</section>
	<Button :disabled="state === 'preparing'" @click="run(print)">Print</Button>
	<Button :disabled="pending" @click="run(download)">Excel</Button>
	<p v-if="error" role="alert">{{ error }}</p>
</template>
```

Spool copies a mounted report and waits for styles, fonts, and images. Print opens the browser dialog. Pick **Save as PDF** there if the browser offers it. The print call cannot confirm that the user saved the file.

## Check the workbook

Open the workbook. A SKU such as `0017` should keep its leading zeroes. A quantity should work in a sum. The heading outside the table prints but stays out of Excel. Put any title that belongs in the workbook inside a table row.

See the [Spool reference](/docs/reference/spool/) for worksheet helpers and the [Loom reference](/docs/reference/loom/) for export controls.
