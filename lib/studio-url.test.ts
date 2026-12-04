import { describe, expect, it } from 'vitest'
import {
  LOCAL_STUDIO_ORIGIN,
  allowedStudioOrigins,
  standaloneStudioUrl,
  studioCorsHeaders,
} from './studio-url'

describe('standaloneStudioUrl', () => {
  it('is null when unset or invalid', () => {
    expect(standaloneStudioUrl(undefined)).toBeNull()
    expect(standaloneStudioUrl('')).toBeNull()
    expect(standaloneStudioUrl('not a url')).toBeNull()
    expect(standaloneStudioUrl('javascript:alert(1)')).toBeNull()
  })

  it('returns a standalone URL without a trailing slash', () => {
    expect(standaloneStudioUrl('https://example.sanity.studio/')).toBe('https://example.sanity.studio')
    expect(standaloneStudioUrl('https://studio.example.com')).toBe('https://studio.example.com')
  })

  it('ignores the embedded Studio, which would redirect to itself', () => {
    expect(standaloneStudioUrl('https://www.example.com/studio')).toBeNull()
    expect(standaloneStudioUrl('http://localhost:3000/studio/')).toBeNull()
    expect(standaloneStudioUrl('https://www.example.com/studio/structure')).toBeNull()
  })
})

describe('allowedStudioOrigins', () => {
  it('is empty with an embedded Studio in production', () => {
    expect(allowedStudioOrigins(undefined, 'production')).toEqual([])
    expect(allowedStudioOrigins('https://www.example.com/studio', 'production')).toEqual([])
  })

  it('allows the standalone origin, plus sanity dev in development', () => {
    expect(allowedStudioOrigins('https://example.sanity.studio', 'production')).toEqual([
      'https://example.sanity.studio',
    ])
    expect(allowedStudioOrigins(undefined, 'development')).toEqual([LOCAL_STUDIO_ORIGIN])
  })
})

describe('studioCorsHeaders', () => {
  const studio = 'https://example.sanity.studio'

  it('echoes an allowed origin and never a wildcard', () => {
    const headers = studioCorsHeaders(studio, studio, 'production')
    expect(headers?.['Access-Control-Allow-Origin']).toBe(studio)
    expect(headers?.Vary).toBe('Origin')
  })

  it('refuses other origins and missing origins', () => {
    expect(studioCorsHeaders('https://evil.example', studio, 'production')).toBeNull()
    expect(studioCorsHeaders(null, studio, 'production')).toBeNull()
    expect(studioCorsHeaders(LOCAL_STUDIO_ORIGIN, studio, 'production')).toBeNull()
  })
})
