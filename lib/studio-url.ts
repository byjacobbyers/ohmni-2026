/**
 * Where the Studio lives, for the Next app.
 *
 * Embedded (default): the Studio is this app's own `/studio` route.
 * Standalone: the Studio is deployed on its own origin (`sanity deploy`) and
 * `NEXT_PUBLIC_SANITY_STUDIO_URL` points at it. Everything here is pure so
 * `next.config.ts`, route handlers and tests can share it.
 */

/** Local origin of `sanity dev`, allowed to call the app's Studio endpoints in development. */
export const LOCAL_STUDIO_ORIGIN = 'http://localhost:3333'

function parse(url: string | undefined | null): URL | null {
  const raw = url?.trim()
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed : null
  } catch {
    return null
  }
}

/**
 * The standalone Studio URL (no trailing slash), or null when the Studio is
 * embedded. A URL whose path is `/studio` is the embedded Studio itself, so
 * it never counts: redirecting `/studio` to it would loop.
 */
export function standaloneStudioUrl(studioUrl: string | undefined | null): string | null {
  const parsed = parse(studioUrl)
  if (!parsed) return null
  const path = parsed.pathname.replace(/\/+$/, '')
  if (path === '/studio' || path.startsWith('/studio/')) return null
  return `${parsed.origin}${path}`
}

/** Origins allowed to call the app's Studio-only endpoints cross-origin. */
export function allowedStudioOrigins(
  studioUrl: string | undefined | null,
  nodeEnv: string | undefined
): string[] {
  const origins: string[] = []
  const standalone = standaloneStudioUrl(studioUrl)
  if (standalone) origins.push(new URL(standalone).origin)
  if (nodeEnv === 'development') origins.push(LOCAL_STUDIO_ORIGIN)
  return origins
}

/**
 * CORS headers for a request from the standalone Studio, or null when the
 * request's Origin is not an allowed Studio origin. Never a wildcard.
 */
export function studioCorsHeaders(
  requestOrigin: string | null | undefined,
  studioUrl: string | undefined | null = process.env.NEXT_PUBLIC_SANITY_STUDIO_URL,
  nodeEnv: string | undefined = process.env.NODE_ENV
): Record<string, string> | null {
  if (!requestOrigin) return null
  if (!allowedStudioOrigins(studioUrl, nodeEnv).includes(requestOrigin)) return null
  return {
    'Access-Control-Allow-Origin': requestOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  }
}

/** Copy of `res` with the Studio CORS headers added when the origin is allowed. */
export function withStudioCors(res: Response, requestOrigin: string | null | undefined): Response {
  const cors = studioCorsHeaders(requestOrigin)
  if (!cors) return res
  const headers = new Headers(res.headers)
  for (const [key, value] of Object.entries(cors)) headers.set(key, value)
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
}

/** Preflight response for a Studio-only endpoint. */
export function studioPreflight(requestOrigin: string | null | undefined): Response {
  const cors = studioCorsHeaders(requestOrigin)
  return cors ? new Response(null, { status: 204, headers: cors }) : new Response(null, { status: 403 })
}
