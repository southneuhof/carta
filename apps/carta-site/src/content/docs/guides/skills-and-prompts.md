---
title: Ask for changes
description: Prompts for extending features, adding exports, fixing bugs, and requesting read-only reviews.
---
Open your project folder in your agent and describe the change you want.

## Extend a feature

When a change adds fields, permissions, or workflow steps, update and approve the plan first:

```text
Update plans/suppliers/design.md so each supplier can store a tax ID and a PDF certificate attachment.
Ask me about any unresolved validation or storage rules, then wait for my approval.
```

After approving, stop `pnpm dev` if you use the local file database, then build:

```text
Implement the approved tax ID and certificate changes in plans/suppliers/design.md.
Run database and contract sync, module checks, and browser proof on the create and edit forms.
```

## Add PDF or Excel exports

```text
Add PDF and XLSX list exports to the Suppliers list.
Allow exports only for users with export-suppliers permission, and include only the visible columns.
```

## Fix a bug

State what should happen and what happens now, and ask for a regression test:

```text
Fix a bug in Suppliers.
When saving a supplier with a duplicate code in different letter case, the server should reject the request and show a field error on code.
Right now, saving fails with a server error.
Add a focused regression test and run full module verification.
```

## Request a read-only review

```text
Review the Suppliers feature against plans/suppliers/design.md.
Check access rules, edge cases, and automated test coverage.
List every gap with exact file paths, and make no edits.
```

For manual skill instructions if your agent does not read `.agents/skills/` automatically, see [Commands and workspace](/docs/reference/commands/).

Next, verify changes in [Check the result](/docs/guides/verify-and-review/).
