---
title: Glossary
description: The terms used in Carta designs, prompts, and code reviews.
---
Use these terms when you [describe a module](/docs/workflow/design/). Record names that have a special meaning in your project in `CONTEXT.md`.

## Application design

| Term | Meaning | Products example |
|---|---|---|
| Module | One application responsibility and the code that owns it | The product catalog |
| Workflow | A sequence of operations that achieves a business goal | Find a product, edit its name, and save it |
| Operation | One read or write action | Search for products |
| Contract | An agreement at a boundary between parts of a system | A search result contains records and a total |
| Skill | Instructions the agent reads for a specific type of task | `$carta-module-design` describes how to draft the catalog rules |

## Data and API

| Term | Meaning |
|---|---|
| Table | A Drizzle definition of storage, defaults, constraints, indexes, and relationships |
| Schema | Code that parses or converts values at a boundary |
| Entity | Sprindle configuration that connects a table, schemas, and persistence behavior |
| API route | An HTTP method and path for an operation |
| Scope | Context, access, entity, and hooks that a group of API routes inherits |
| Wire protocol | The [HTTP agreement](/docs/http/) between the client and server |
| OpenAPI | A machine-readable description of operations and their inputs and outputs |

## Web application

| Term | Meaning |
|---|---|
| Resource | A Loom declaration of record identity, shared fields, and operations |
| View | A list, detail, or form that uses a resource |
| Web route | A browser path and the page it opens |
| Adapter | Application code that connects the framework to a service such as storage or access control |
| Draft | Editable form values before submission. In a design file, `Design: Draft` instead means the decisions await approval. |
