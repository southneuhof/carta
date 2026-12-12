---
title: "Routes and navigation"
description: "Connect Vue pages, access rules, and navigation entries, including custom workspaces and nested routes."
---
A page can have a valid URL and still be absent from the menu. The starter defines page placement, route access, and menu visibility separately.

```text
Use $carta-module-development to connect the approved
Products pages under Catalog. Trace each menu entry to its
route file, access check, and API operation. Show which links
a viewer and an editor can follow. Include a direct visit
to the edit URL and a browser Back check.
```

## Place the pages

For a module under **Catalog**, the following files belong in `apps/web/src/routes/(authenticated)/`. The group in parentheses selects the authenticated layout and adds no URL segment.

| File | Example URL |
|---|---|
| `catalog/products/index.route.vue` | `/catalog/products` |
| `catalog/products/create.route.vue` | `/catalog/products/create` |
| `catalog/products/[productId]/detail.route.vue` | `/catalog/products/p42/detail` |
| `catalog/products/[productId]/edit.route.vue` | `/catalog/products/p42/edit` |

A sibling page replaces the list. To keep a detail page visible while a child changes, pair `detail.route.vue` with a `detail/` directory. Put `AppRouterView` in the parent. Add `detail/index.route.vue` if the default child needs its own route identity.

Run `pnpm --filter @southneuhof/framework-web routes:generate` after changing route files. Check the generated route names in `apps/web/src/route-map.d.ts`.

## Connect access and the menu

1. In `apps/web/src/framework/routeAccess.ts`, register the [resource](/docs/loom/resources/) and its routes. Map each record ID to the parameter name that the route file declares.
2. Use the permission for the API operation behind each page. The starter derives it from the HTTP method and OpenAPI path. A custom page outside a resource can use `meta.permission`.
3. In `apps/web/src/manifest/navigation.ts`, add the landing page to a `kind: 'module'` group. Use `kind: 'standalone'` for a direct page such as `/dashboard`.
4. Check [server access](/docs/sprindle/access/) separately. A hidden link cannot prevent a direct API call.

For example, the starter maps its optional Users edit route to the update operation. The `recordRoute` helper in `routeAccess.ts` maps a record ID to the web parameter `userId`. The HTTP path calls that parameter `id`.

```ts
recordRoute(
	'settings-users-edit',
	permission('PATCH', '/users/update/{id}'),
	id => ({ userId: id }),
)
```

The role-based access control template can change. If your project uses a different policy, ask the agent to trace that policy before changing a route.

## Build a custom workspace

Use [ListView](/docs/loom/views/) when only the record layout changes. For a split queue with independent list and selection state, use `useCollection` for the queue and `useRecord` for the selection. Show a distinct state when the queue is empty.

Use `ViewTabs` with a local `v-model` to switch layouts on the same page. Use named `RoutedTabItem` targets when a tab needs a URL. Import buttons, dialogs, and other controls from [Loom M3](https://loom-m3.southneuhof.tech/).

Check a deep link after a reload. The correct menu item should remain active. Switch between records and confirm that the child content follows the new parent ID.
