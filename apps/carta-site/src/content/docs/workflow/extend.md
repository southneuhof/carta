---
title: "Extend an existing module"
description: "Trace an existing behavior, distinguish a repair from a new rule, and ask your agent to change only the affected parts."
---

When you ask for a change, identify the behavior your team already agreed on. A bug fix restores that behavior. A new rule changes the agreement, even if the code change is small.

## Trace the current behavior

The [Users example](/docs/users/) comes from the starter's replaceable access control template. If your project still has it, try this request.

```text
Use $carta-module-development to review /settings/users.
Can someone filter the list by account status? Compare the page,
the Loom resource, and GET /users/list. Check any existing design.
Report the evidence for each layer. Do not change files.
```

In the starter, the web page shows the status column. The API accepts a status filter. The page does not give the user a control to set it.

| File | What to look for |
| --- | --- |
| `apps/api/src/routes/(authenticated)/users/list/+server.ts` | The list declares `statusCode` in `enumFilters` and requires `list-users`. |
| `apps/api/src/routes/(authenticated)/users/schema.ts` | The status codes are `active`, `non_active`, `expired`, and `expiring_soon`. |
| `apps/web/src/routes/(authenticated)/settings/users/users.resource.ts` | The list displays `statusCode`. |
| `apps/web/src/routes/(authenticated)/settings/users/index.route.vue` | The page passes the resource to `ListView` without a filter definition. |

Compare these findings with your own checkout. An API option alone does not establish that a page must expose it.

## Add a new filter

If your project never promised a filter, specify how the new control should work. Ask the agent to revise the existing design in place. If the module has no design, ask for an initial draft.

```text
Use $carta-module-design to add a status filter to the Users list.
Start with all accounts the signed-in user may see. Allow one
status at a time. Clearing the filter must preserve the search.
Keep existing access rules and use the current API.
Update plans/users/design.md or draft it if absent.
Show the changed decisions and wait for approval.
```

For a material revision of a delivered design, expect `Design: Draft` and `Implementation: Needs update`. A wording correction preserves both statuses.

After review, approve the revision and ask for the change.

```text
I approve plans/users/design.md. Use $carta-module-development
to implement the filter. Check a search that matches both an
active and an expired account. Show the filtered list and what
happens when you clear the filter. Keep the change in the app.
```

Check that the selected status narrows the search results. Clearing it should restore both accounts without exposing records outside the caller's access.

## Repair an existing filter

In a project that already guarantees this behavior, losing the search on clear is a bug. Give the agent a reproduction and the existing rule.

```text
Use $carta-module-development to fix the Users list.
Search for "Lee", select Expired, then clear the status.
The list now shows everyone. The approved design says the search
must remain "Lee". Reproduce the issue, fix it, and show the
same sequence afterward. Preserve all other list behavior.
```

Keep the current approval for repairs within scope. If the agent discovers that the fix requires a different access rule or API contract, review the affected decision first. Then [verify the change](/docs/workflow/verify/).
