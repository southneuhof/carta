---
title: What is Loom?
description: Learn how a Loom resource connects Vue pages to the API and lets a list, a detail page, and a form share product fields.
---

Loom is Carta’s framework for building Vue pages. It lets you describe a record once and use it in several places. A product’s name might appear in a list, at the top of a detail page, and in an editable field.

## One product, several views

In the [Products example](/docs/products/), the catalog has a name and a stock keeping unit (SKU) for each product. A **resource** describes how to identify a product, what its fields mean, and which operations the app supports.

A **view** uses one of those operations to build the page the user sees. Your app chooses which URL opens each page.

| What the user does | What the resource provides |
| --- | --- |
| Search the catalog | The columns to show and a function that loads matching products |
| Open a product | The fields to display and a function that loads one product by ID |
| Edit the product | The editable fields, the rules for checking them, and a function that saves changes |

The product keeps the same ID when someone changes its name. That lets the list and detail page refer to the same record after an edit.

## Follow a save

An editor changes a product’s SKU to `A-100`. While the editor types, the form holds a **draft**. The saved product still has its original code.

When the editor selects **Save**, the form checks the draft and passes the parsed values to the update operation. In the starter, the operation calls the API through a client that uses types generated from OpenAPI.

If another product already uses `A-100`, the [Sprindle API](/docs/sprindle/) can return an issue for `sku`. The form can show the message beside the SKU field so the editor can correct it. The server decides whether to accept the write.

## Loom and Loom M3

Use **Loom** to decide which fields belong in a form, how to load the record, and what happens on save. Use [Loom M3](https://loom-m3.southneuhof.tech/) to look up an individual control, such as the text field where the editor enters the SKU.

For a change that affects several pages, ask your agent to start with the resource.

```text
Use $carta-module-development to trace the SKU field in Products.
Show where the list displays it, where the form edits it, and
how an API error reaches that field. If I change the label to
“Product code”, which pages will pick up the change?
Show me the files first. Make no edits.
```

Continue with [resources and the web client](/docs/loom/resources/) to see a resource declaration in the starter.
