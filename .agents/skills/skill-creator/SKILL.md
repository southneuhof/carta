---
name: skill-creator
description: Create or update a Codex skill with appropriately scoped instructions and supporting resources.
metadata:
  short-description: Create or update a skill
---

# Skill creator

1. Define the user's outcome and triggers with representative requests.
   Check existing skills and resources before creating a new one. Keep
   permissions, product choices, and scope with the user.
2. Name the folder and skill with the same lowercase hyphenated name. Use
   `name` and a short trigger-oriented `description` in YAML frontmatter.
   Create the smallest useful `SKILL.md`. Use the
   [writing guidance](../writing-for-agents/SKILL.md) to place steps and references.
3. Include only guidance that changes decisions. Keep essential facts and
   actions in the entry point. Put distinct conditional detail in referenced
   files and output templates in `assets/`. Add scripts for repeatable or
   fragile actions. Keep inherited policies and unrelated workflows out.
4. Validate frontmatter, links, and resource paths. Exercise scripts that
   changed. When needed, try representative requests in a clean context
   and revise instructions that cause wrong routing or results.

## Tools

- `scripts/init_skill.py <skill-name> --path <output-directory> [--resources scripts,references,assets] [--examples]`
- `scripts/quick_validate.py <path-to-skill-folder>`
- `scripts/generate_openai_yaml.py <path-to-skill-folder> --interface key=value`

## UI metadata

In `agents/openai.yaml`, use unquoted keys and quote string values. The
`interface` keys are `display_name`, `short_description` (25–64 characters),
`icon_small`, `icon_large`, `brand_color`, and `default_prompt`. Use relative
icon paths under `assets/` and mention the skill as `$skill-name` in the prompt.
A `dependencies.tools` entry uses `type: "mcp"`, `value`, `description`,
`transport`, and `url`. Omit `policy.allow_implicit_invocation` for the default
implicit access. Set it to false for explicit invocation. The generator
replaces the file. Edit existing metadata in place to preserve other fields.
