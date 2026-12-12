---
title: "Design a module"
description: "Give your agent a business problem, review the decisions in the draft, and approve the behavior you want it to build."
---

Start with a decision someone will make in your app. For example, a clerk counts twelve notebooks at a store. Can another clerk at the same store replace that count? The answer affects the records you keep and who can change them.

## Survey the project

If you built [Products](/docs/products/), use that catalog for this example. Ask the agent to find what your project already supports before it proposes new tables or roles.

```text
Use $carta-module-design to survey this checkout for a stock count
workflow. Find how we identify a product, a store, and the stores
a clerk may access. Cite the files and flag anything missing.
Separate what you observed from what you inferred.
Return findings only. Do not edit files or query a live database.
```

Check the findings. A Products table proves that a product exists. It tells you nothing about which stores a clerk can access. If you have no store assignments, decide where they should come from before you approve the workflow.

## Ask for a draft

Give the agent the actor, the action, and the result. Include a case that must fail and say what must stay unchanged. Name anything outside the scope.

```text
Use $carta-module-design to draft plans/stock-counts/design.md.
Clerks can count products at their assigned stores. Save the product,
store, business date, quantity, and the clerk who submitted the count.
Zero is a valid quantity. Reject negative quantities.
Never change inventory balances or create purchase orders.
Flag choices that affect the records we keep or who can edit them.
Recommend an option for each choice. Stop after the draft.
```

The agent uses the [design template](https://github.com/southneuhof/carta/blob/main/.agents/skills/carta-module-design/assets/design-template.md). Open the resulting file. A new design starts with `Design: Draft` and `Implementation: Not started`.

## Decide what happens on a second count

Suppose your team wants an audit trail. A second clerk must never overwrite the first clerk's work. Give the agent a concrete case.

```text
At the same store, Ana records 12 for A-100. Ben submits 10 for
the same product and business date. Keep Ana's count and reject
Ben's submission. Show Ben the saved count. Exclude corrections
from this release. Revise the draft and show the affected rules.
```

Look for a workflow table like this excerpt in the revised design.

| Trigger | Result and effects | Next step |
| --- | --- | --- |
| A clerk submits the first count at an assigned store. | Save the count with the signed-in clerk's identity. | Show the saved count. |
| A clerk submits another count for the same store, product, and date. | Reject the duplicate and preserve the first count. | Show the saved count to the authorized clerk. |
| A clerk submits a count for an unassigned store. | Deny access and leave all counts unchanged. | Let the clerk select an assigned store. |

Check what happens if two clerks submit at once. Ask the agent to explain how the API will preserve one count. Keep details of individual implementation steps outside the design.

## Approve the design

Resolve outstanding questions about access, business dates, and ownership. Then approve the specific file.

```text
I approve plans/stock-counts/design.md.
Use $carta-module-development to implement the approved design.
Show that a duplicate cannot replace the saved count and that
an unassigned clerk cannot write to the store.
```

Approval changes the design to `Approved`. The agent marks implementation `In progress` while it works. [Review the results](/docs/workflow/verify/) before you rely on the module.
