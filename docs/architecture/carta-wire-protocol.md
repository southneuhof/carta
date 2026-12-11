# Carta HTTP wire protocol

Carta web connects to a backend through HTTP and an OpenAPI 3.1 JSON document.
Use this contract with Sprindle, Laravel, Go, or Rust.

## Requests and responses

For collection reads, use the following query parameters. Declare any additional
filters and permitted sort keys on the operation in OpenAPI.

| Parameter | Value |
|---|---|
| `page` | Integer from 1. The Sprindle default is 1. |
| `pageSize` | Integer from 1 through 200. The Sprindle default is 10. |
| `search` | Optional search text. |
| `sort` | Optional sort key from the operation. |
| `order` | `asc` or `desc`. The Sprindle default is `asc`. |

| Result | JSON body |
|---|---|
| Collection | `{ data, meta }` with an array in `data` and integer `page`, `pageSize`, and `total` in `meta`. Apply access and filters to `total` before paging. |
| Record read, create, or update | `{ data }` with the public record. |
| Delete | `{ ok: true }` |
| Error | `{ error, message?, issues?, details? }` |

Use an HTTP error status and a stable string in `error`. Each entry in
`issues` has `{ path, message, code? }`. A path is an array of field names and
array indexes. Use `message` for readable text and `details` for structured
information the client can use.

## Identity and access

Return the signed-in identity from `GET /me` as
`{ data: { userId, user, roleCodes, permissions } }`. Return HTTP 401 when
there is no valid session. The web app uses `permissions` to show routes and
actions. Declare each permission-protected operation's code as `x-permission`
in OpenAPI. Enforce the operation permission and record access on the server.

## Connect the web app

1. Publish a bundled OpenAPI 3.1 JSON document with the paths, methods, and
   schemas the web app uses. With Sprindle, run
   `pnpm --filter @southneuhof/api contract:build`. The default source is
   `apps/api/.carta/openapi.json`. The running API also serves `/openapi.json`.
   With Laravel, Go, or Rust, publish the equivalent contract from that backend.
2. Set `source` in [carta.api.json](../../apps/web/carta.api.json) to the document
   path relative to `apps/web` or to its HTTP(S) URL. Set `VITE_API_URL` to
   the runtime API base URL. Support the web app's sign-in and sign-out calls
   and its session cookies, or adapt its auth screens. For separate origins,
   allow the web origin and credentials in the backend CORS configuration.
3. Run `pnpm --filter @southneuhof/framework-web api:sync`. This generates the
   client types and runtime schema metadata. Update the app resource paths if
   the backend exposes different operations.
