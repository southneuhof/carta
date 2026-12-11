# Agent rules

- Use ASD-STE100 Simplified Technical English. Write no code comments.
- Justify and reuse code. Keep changes in scope and minimal. Preserve other work.
- Validate only HTTP/RPC, user input (Zod), browser storage, and dynamic permissions. Trust typed configs and props.
- Use standard TypeScript interfaces and generics. No conditional-type error brands.
- Keep code flat and smaller. Delete dead logic, collapse branches, and use dependency features over forwarding layers.
- Justify tests with observable behavior. Ban tautologies and `as any` or `as never` casts solely to assert throws on type-invalid input.
- Use $verify-carta-module for module proof and $test-audit before writing, changing, or reviewing tests.
- Follow the [Carta HTTP wire protocol](docs/architecture/carta-wire-protocol.md). Generate web types from OpenAPI 3.1.
- Use the current contract. Add aliases or wrappers only if requested.
- Change framework packages only on explicit request. Keep unsupported behavior local.
- Follow the [upstream update procedure](docs/framework-sync.md#update-carta-packages-in-a-project) for access, recovery, conflicts, and checks.
- Use $carta-audit for Sprindle and Loom audits.
- Read $carta-module-development for module work or review, including `plans/*/design.md`.
- Use $carta-module-design for new designs and material contract changes.
- Read $api-conventions before changing `apps/api`.
- Read $web-ui-surfaces and [DESIGN.md](DESIGN.md) for web routes, resources, forms, or pages.
- Use the [resource guide](docs/resource_system_overhaul/ARCHITECTURE.md) only for Loom resource internals or `scripts/check-surface-architecture.mjs`. For modules use $web-ui-surfaces and `packages/loom/CATALOG.md` as needed.
- Report failed, blocked, and unverified work.
