import { describe, expect, it } from 'vitest'
import { app } from '../app'
import type { OpenApiDocument } from '@southneuhof/sprindle'
import { authorizationModules } from '../authorization/catalog'

describe('HTTP route contract', () => {
  it('publishes a catalog permission for each administration operation', async () => {
    const response = await app.request('/openapi.json')
    expect(response.status).toBe(200)
    const document: OpenApiDocument = await response.json()
    const grants = new Set(authorizationModules.flatMap((module) => module.permissions.map(({ code }) => code)))
    for (const [path, methods] of Object.entries(document.paths)) {
      if (!/^\/(users|roles|permissions)\//.test(path)) continue
      for (const [method, operation] of Object.entries(methods)) {
        expect(operation, `${method} ${path}`).toMatchObject({ 'x-permission': expect.stringMatching(/./) })
        const permission = (operation as Record<string, unknown>)['x-permission']
        expect(grants, `${method} ${path}`).toContain(permission)
      }
    }
  })

  it('publishes permission, paging, and domain error contracts', async () => {
    const response = await app.request('/openapi.json')
    const document: OpenApiDocument = await response.json()
    expect(document.paths['/roles/list'].get).toMatchObject({
      'x-permission': 'list-roles',
      parameters: expect.arrayContaining([
        { name: 'pageSize', in: 'query', required: false, schema: expect.objectContaining({ default: 10, minimum: 1, maximum: 200 }) },
      ]),
      responses: {
        200: { content: { 'application/json': { schema: { required: ['data', 'meta'] } } } },
        400: { content: { 'application/json': { schema: { $ref: '#/components/schemas/HttpError' } } } },
      },
    })

    expect(document.components.schemas.HttpError).toMatchObject({
      properties: { issues: { items: {
        required: ['path', 'message'],
        properties: { path: { type: 'array', items: { type: ['string', 'number'] } } },
      } } },
    })

    expect(document.paths['/roles/delete/{id}'].delete).toMatchObject({
      'x-permission': 'delete-roles',
      responses: {
        409: { content: { 'application/json': { schema: { $ref: '#/components/schemas/DeleteRolesDeleteId409' } } } },
      },
    })
    expect(document.components.schemas.DeleteRolesDeleteId409).toMatchObject({
      properties: {
        error: { const: 'role_in_use' },
        details: { properties: { assignmentCount: { type: 'integer' } }, required: ['assignmentCount'] },
      },
    })
  })

  it('keeps public and authenticated access', async () => {
    expect((await app.request('/health')).status).toBe(200)
    expect((await app.request('/openapi.json')).status).toBe(200)
    for (const path of ['/me', '/files', '/users/list', '/roles/list', '/permissions/list']) {
      expect((await app.request(path)).status).toBe(401)
    }
  })
})
