import { createOgImageResponse } from '@/lib/og-image-response'
import { getOgSanityClient } from '@/sanity/lib/og-sanity-client'
import { ogRouteDataQuery } from '@/sanity/queries/documents/og-route-query'
import type { OgRouteDoc, OgRouteSite } from '@/lib/og-image-response'
import { toLocale } from '@/lib/i18n'
import { studioPreflight, withStudioCors } from '@/lib/studio-url'

export const runtime = 'edge'

const DOC_TYPES = ['page', 'event', 'post'] as const
type DocType = (typeof DOC_TYPES)[number]

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i

type PreviewBody = {
  slug?: string
  type?: string
  title?: string
  heading?: unknown
  background?: string | null
  lang?: string
}

/**
 * Studio-only: renders OG from the **current form** heading/background + Sanity for doc/site shell.
 * Avoids lag where GET /api/og only sees persisted CMS state. Open in production too so the Studio preview follows unsaved edits.
 *
 * Unlike GET /api/og, we never 307 to `shareGraphic` here so editors always see the generated card
 * (custom uploads still win for real metadata via GET /api/og and `generateMetadata`).
 */
async function render(request: Request): Promise<Response> {
  let body: PreviewBody
  try {
    body = (await request.json()) as PreviewBody
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }

  const slug = typeof body.slug === 'string' ? body.slug : ''
  const typeRaw = typeof body.type === 'string' ? body.type : ''

  if (!slug || !SLUG_RE.test(slug) || !DOC_TYPES.includes(typeRaw as DocType)) {
    return new Response('Bad request', { status: 400 })
  }

  const docType = typeRaw as DocType
  const lang = toLocale(body.lang)

  let data: { doc: OgRouteDoc | null; site: OgRouteSite | null }
  try {
    data = await getOgSanityClient().fetch(ogRouteDataQuery, { slug, docType, lang })
  } catch {
    return new Response('Upstream error', { status: 502 })
  }

  const doc = data.doc
    ? {
        ...data.doc,
        // Live form title wins when auto-share heading is empty (synthetic H2 default).
        ...(typeof body.title === 'string' && body.title.trim()
          ? { title: body.title.trim() }
          : {}),
      }
    : null
  const site = data.site

  if (!doc) {
    return new Response('Not found', { status: 404 })
  }

  return createOgImageResponse({
    doc,
    site,
    headingPortableOverride: body.heading,
    backgroundOverride: body.background ?? undefined,
  })
}

/** Preflight for the standalone Studio, which calls this cross-origin. */
export function OPTIONS(request: Request) {
  return studioPreflight(request.headers.get('origin'))
}

export async function POST(request: Request) {
  return withStudioCors(await render(request), request.headers.get('origin'))
}
