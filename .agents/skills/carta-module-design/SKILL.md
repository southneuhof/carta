---
name: carta-module-design
description: Survey modules and prepare initial designs or material contract revisions for approval.
---

# Carta module design

## Classify the task

| Request | Work |
|---|---|
| Survey | Report findings. Write a design only if requested. |
| New module or independent workflow | Prepare an initial design. |
| Material change to behavior, data, permissions, or API | Revise the affected decisions for approval. |
| Maintenance within the current contract | Use current task authorization and existing decisions. |

## Discover

Honor source restrictions through delivery and handoff. Use permitted source
and current behavior. Use [CONTEXT.md](../../../CONTEXT.md) for terms.
Distinguish observations, proposals, assumptions, and exclusions. Ask only
about unresolved choices that affect behavior, access, stored data, or scope.
State the consequence and recommendation. Resolve routine choices from APIs.
End a survey with findings.

## Write and approve

Use the [template](assets/design-template.md) at `plans/<module>/design.md`.
Revise an existing design in place. Reference schemas for standard fields
and the [wire protocol](../../../docs/architecture/carta-wire-protocol.md) for
HTTP. Record changed rules, ownership, access, effects, and workflow branches
by trigger, result, and next step. Keep execution notes and history elsewhere.

Check feasibility and write authority. Read [DESIGN.md](../../../DESIGN.md)
and [$web-ui-surfaces](../web-ui-surfaces/SKILL.md) for web work.

A design starts `Draft` and becomes `Approved` on explicit user approval.
Implementation is `Not started`, `In progress`, `Current`, or `Needs update`.
Material changes return the design to `Draft` and existing delivery to
`Needs update`. Wording corrections preserve status. After approval, use
[$carta-module-development](../carta-module-development/SKILL.md) for authorized delivery.
