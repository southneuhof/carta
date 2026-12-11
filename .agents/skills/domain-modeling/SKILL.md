---
name: domain-modeling
description: Define Carta application terms in CONTEXT.md or record a consequential domain decision in an ADR.
---

# Domain modeling

1. Read [CONTEXT.md](../../../CONTEXT.md) or follow `CONTEXT-MAP.md` if present.
   Compare the user example, current behavior, requested rule, and owning code.
   Resolve meaning with concrete cases. Ask only when the product rule changes.
2. Add confirmed domain terms to the glossary as a term and short definition.
   Record synonyms to avoid when they cause ambiguity. Group by domain only
   when useful. Use a root glossary for one context. For multiple contexts,
   link each glossary and describe shared terms or events in the map.
3. Use an ADR for an agreed trade-off that is costly to reverse or surprising
   without context. Create `docs/adr/` when needed. Name the file
   `NNNN-slug.md` with the next number. Use a short title, context, decision,
   and reason. Add status, alternatives, or consequences only when useful.

The module design owns rules and approval. Keep ordinary implementation
choices with their owners. Verify one meaning per changed term and an
identifiable authority for each decision. Report unresolved conflicts.
