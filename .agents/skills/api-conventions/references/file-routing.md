# Backend file routing

Use Sprindle's [file-route contract](../../../../packages/sprindle/docs/reference.md#file-routes)
for paths, inheritance, hooks, and exports. Normal commands generate routes;
there is no manual registry.

Keep shared identity and authorization in their owning scope and operation
policy in the route. Moving a route changes URLs and inherited access; check
consumers.

Run `pnpm --filter @southneuhof/api contract:build` to generate the route
artifacts and publish OpenAPI 3.1. Web code uses the
[HTTP contract](../../../../docs/architecture/carta-wire-protocol.md).
