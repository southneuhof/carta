---
title: Ask for changes
description: Copyable prompt patterns for extending features, adding exports, fixing bugs, and requesting read-only reviews.
---
Open your project root folder directly in your AI coding agent and ask for changes in plain language. Your agent reads `AGENTS.md` and picks the right playbook under `.agents/skills/` automatically.

## Extend an existing feature

When an update adds fields, changes permissions, or alters workflows, update the plan first and approve it before your agent edits application code.

```text
Update plans/suppliers/design.md so each supplier can store a tax ID and a PDF certificate attachment.
Ask me about any unresolved validation or storage rules, then wait for my approval.
```

If you use the default embedded local database, stop `pnpm dev` before sending the build prompt below so migrations can run.

```text
Implement the approved tax ID and certificate changes in plans/suppliers/design.md.
Run database and contract sync, module checks, and browser proof on the create and edit forms.
```

## Add PDF or Excel exports

Carta supports browser print PDF exports and Excel XLSX downloads directly from list and detail views.

```text
Add PDF and XLSX list exports to the Suppliers list.
Allow exports only for users with export-suppliers permission, and include only the visible columns.
```

## Report and fix a bug

State what should happen and what happens instead. Ask your agent to add an automated test that fails before the fix and passes after it.

```text
Fix a bug in Suppliers.
When saving a supplier with a duplicate code in different letter case, the server should reject the request and show a field error on code.
Right now, saving fails with a server error.
Add a focused regression test and run full module verification.
```

## Ask for a read-only review

Before you accept a large change or clean up an older feature, ask your agent to inspect the code without editing any files.

```text
Review the Suppliers feature against plans/suppliers/design.md.
Check access rules, edge cases, and automated test coverage.
List every gap with exact file paths, and make no edits.
```

If your AI agent does not auto-discover `.agents/skills/`, or if you want to inspect the full skill routing table and update commands, see [Commands and workspace](/docs/reference/commands/).

Next, learn how to verify what your agent built in [Check the result](/docs/guides/verify-and-review/).
