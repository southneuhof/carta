# Web file routing

## Module navigation

Declare `kind: 'module' | 'standalone'` in `apps/web/src/manifest/navigation.ts`.
Module targets are static `/<name>/<submodule>` URLs. Put a landing page at
`<name>/<submodule>/index.route.vue`; record routes extend that path.
Standalone targets are direct pages at `/<name>`. Public routes and pages
outside navigation are exempt. Type checks, builds, and Vite generation check
the resolved paths and overrides.

## Page placement

Ordinary folders add URL segments. An `index.route.vue` is replaced by its
siblings. A route file plus a matching folder retains that route as a parent.
Render `AppRouterView` or `RouterView` in the parent. A conditional outlet is valid.

```text
users/[userId]/detail.route.vue
users/[userId]/detail/roles/index.route.vue
users/[userId]/detail/roles/[roleId]/detail.route.vue
```

Use dotted segments to keep the URL and leave a rendered parent. For example,
`users/[userId]/detail.roles.[roleId].detail.route.vue` leaves User Detail.
The containing folders still set higher parents. Keep one definition per
route. Generation rejects duplicates, layout collisions, and absent outlets.
An empty index child may share its parent's URL.

`AppRouterView` renders its default slot when no child matches at that depth.
A matched child owns loading, error, and access feedback. Put persistent
content beside the outlet. Use an index child when content needs its own
route identity for direct links, refresh, or Back. The parent owns any default
redirect. A changed parent ID remounts its subtree. Changes to child ID,
query, or hash keep unchanged parents mounted.

Use Loom `ViewTabs` with named `RoutedTabItem` targets and explicit parameters.
A tab stays active on deeper pages in its section. Tabs carry dotted query
keys, with target values first. Page Back uses the collection `backTo` or an
explicit workflow target. Browser Back uses history.

## Route access

Register resource route keys and operations in `routeAccess.ts`. Standard
operations need a permission code or explicit `null` to skip the code check.
Commands with argument-dependent permission need static `routePermission`
for entry. Execution checks arguments and row context. Use `meta.permission`
for non-resource routes. The API checks access independently of file ancestry.
