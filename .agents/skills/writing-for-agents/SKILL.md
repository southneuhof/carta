---
name: writing-for-agents
description: Write or edit skills, AGENTS.md, CLAUDE.md, and other instructions for agents.
---

# Writing for agents

Write each rule where the agent needs it. Use one source of truth. Put required
steps and common decision rules in the current file. Use references for distinct
conditional tasks. Name the condition and the material in each pointer. Check
that the pointer activates on each intended request.

- Give ordered steps a checkable completion condition. Make prerequisites and
  evidence clear. Split a sequence only when the next step distracts from a
  decision that needs an independent pass.
- Place a concept beside its rules and exceptions. Use familiar terms and
  positive actions. Use prohibitions for hard constraints.
- Keep always-loaded instructions short. Avoid copying simple lookups from
  configuration, commands, or directory layout. Retain unwritten constraints,
  reasons for decisions, and requirements that are difficult to discover.
- Cut duplicate text, stale rules, and instructions that have no effect. Keep
  detail that changes the agent's action. Test routing with a representative task.

## Skill mechanics

Use `name` and `description` frontmatter. In the description, lead with the
action and name each genuine invocation branch once. Allow model invocation
when the agent or another skill needs to discover the skill. Use
`disable-model-invocation: true` on hosts that support it when only the user
should invoke the skill. For Codex UI metadata use
`policy.allow_implicit_invocation: false` in `agents/openai.yaml`.

Split a skill only when requests have distinct triggers or need separate
context. A user-invoked router can help users choose a skill. Keep shared
details in one reference when explicit-only skills need the same rules.
