import { describe, expect, it } from 'vitest'
import { resolveAuthOrigins } from './auth'

describe('resolveAuthOrigins', () => {
  it('prefers explicit BETTER_AUTH_URL and merges comma-separated APP_ORIGIN with Vercel origins', () => {
    const resolved = resolveAuthOrigins({
      BETTER_AUTH_URL: ' https://auth.example.com ',
      APP_ORIGIN: 'https://app.example.com, https://admin.example.com , https://prod.vercel.app',
      VERCEL_PROJECT_PRODUCTION_URL: 'prod.vercel.app',
      VERCEL_BRANCH_URL: 'branch.vercel.app',
      VERCEL_URL: 'deploy-123.vercel.app',
    })

    expect(resolved).toEqual({
      baseURL: 'https://auth.example.com',
      trustedOrigins: [
        'https://app.example.com',
        'https://admin.example.com',
        'https://prod.vercel.app',
        'https://deploy-123.vercel.app',
        'https://branch.vercel.app',
      ],
    })
  })

  it('uses VERCEL_PROJECT_PRODUCTION_URL before VERCEL_URL outside preview deployments', () => {
    expect(resolveAuthOrigins({
      VERCEL_ENV: 'production',
      VERCEL_PROJECT_PRODUCTION_URL: 'carta.example.com',
      VERCEL_URL: 'carta-abc123.vercel.app',
    })).toEqual({
      baseURL: 'https://carta.example.com',
      trustedOrigins: ['https://carta-abc123.vercel.app', 'https://carta.example.com'],
    })

    expect(resolveAuthOrigins({
      VERCEL_URL: 'https://carta-fallback.vercel.app/ignored',
    })).toEqual({
      baseURL: 'https://carta-fallback.vercel.app',
      trustedOrigins: ['https://carta-fallback.vercel.app'],
    })
  })

  it('uses VERCEL_BRANCH_URL before VERCEL_URL in Vercel preview deployments', () => {
    expect(resolveAuthOrigins({
      VERCEL_ENV: 'preview',
      VERCEL_PROJECT_PRODUCTION_URL: 'carta.example.com',
      VERCEL_BRANCH_URL: 'carta-git-feat.vercel.app',
      VERCEL_URL: 'carta-sha123.vercel.app',
    })).toEqual({
      baseURL: 'https://carta-git-feat.vercel.app',
      trustedOrigins: [
        'https://carta-sha123.vercel.app',
        'https://carta-git-feat.vercel.app',
        'https://carta.example.com',
      ],
    })

    expect(resolveAuthOrigins({
      VERCEL_ENV: 'preview',
      VERCEL_PROJECT_PRODUCTION_URL: 'carta.example.com',
      VERCEL_URL: 'carta-sha123.vercel.app',
    })).toEqual({
      baseURL: 'https://carta-sha123.vercel.app',
      trustedOrigins: ['https://carta-sha123.vercel.app', 'https://carta.example.com'],
    })
  })

  it('throws when neither BETTER_AUTH_URL nor Vercel URL variables are present', () => {
    expect(() => resolveAuthOrigins({})).toThrow('BETTER_AUTH_URL is required.')
  })
})
