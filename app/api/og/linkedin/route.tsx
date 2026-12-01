import { NextRequest } from 'next/server'
import {
  createLinkedinCardResponse,
  type LinkedinCardAuthor,
} from '@/lib/linkedin-card-response'
import { getOgSanityClient } from '@/sanity/lib/og-sanity-client'
import { linkedinCardDataQuery } from '@/sanity/queries/documents/linkedin-post-query'
import { urlFor } from '@/sanity/lib/image'

export const runtime = 'edge'

/**
 * LinkedIn Signal card renderer (1080×1350 PNG).
 *
 * GET  ?id=<documentId>[&download=1] — renders from the stored document +
 *      `linkedinSettings`. Used by Studio links and canonical downloads.
 * POST { heading?, title?, background?, author?, download? } — renders from
 *      the request body (current form state, no persistence needed). When
 *      `author` is omitted it is read from `linkedinSettings`.
 *
 * CORS is open on purpose: the Sanity Dashboard app (App SDK) lives on a
 * Sanity-hosted origin and calls POST for live previews and downloads. The
 * endpoint renders public brand imagery and takes no credentials.
 */

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const ID_RE = /^[a-zA-Z0-9._-]+$/

type CardData = {
  doc: { title?: string; signalCard?: { heading?: unknown; background?: string } } | null
  settings: {
    displayName?: string
    companyLine?: string
    avatar?: { asset?: { url?: string } } | null
  } | null
}

function settingsToAuthor(settings: CardData['settings']): LinkedinCardAuthor | null {
  if (!settings) return null
  let avatarUrl: string | null = null
  const avatar = settings.avatar
  if (avatar && typeof avatar === 'object' && avatar.asset && typeof avatar.asset.url === 'string') {
    try {
      avatarUrl = urlFor(avatar as never).width(208).height(208).fit('crop').url()
    } catch {
      avatarUrl = avatar.asset.url
    }
  }
  return {
    name: settings.displayName,
    company: settings.companyLine,
    avatarUrl,
  }
}

function withHeaders(res: Response, download: boolean): Response {
  const headers = new Headers(res.headers)
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v)
  if (download) {
    headers.set('Content-Disposition', 'attachment; filename="signal-card.png"')
  }
  return new Response(res.body, { status: res.status, headers })
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id')
  const download = request.nextUrl.searchParams.get('download') === '1'

  if (!id || !ID_RE.test(id)) {
    return new Response('Bad request', { status: 400, headers: CORS_HEADERS })
  }

  let data: CardData
  try {
    data = await getOgSanityClient().fetch(linkedinCardDataQuery, {
      id: id.replace(/^drafts\./, ''),
    })
  } catch {
    return new Response('Upstream error', { status: 502, headers: CORS_HEADERS })
  }

  if (!data.doc) {
    return new Response('Not found', { status: 404, headers: CORS_HEADERS })
  }

  const res = await createLinkedinCardResponse({
    heading: data.doc.signalCard?.heading,
    title: data.doc.title,
    background: data.doc.signalCard?.background,
    author: settingsToAuthor(data.settings),
  })
  return withHeaders(res, download)
}

type PostBody = {
  heading?: unknown
  title?: string
  background?: string | null
  author?: LinkedinCardAuthor | null
  download?: boolean
}

export async function POST(request: Request) {
  let body: PostBody
  try {
    body = (await request.json()) as PostBody
  } catch {
    return new Response('Invalid JSON', { status: 400, headers: CORS_HEADERS })
  }

  let author = body.author ?? null
  if (!author) {
    // Settings not supplied inline: read the singleton, but render regardless —
    // a preview without the header beats a broken preview.
    try {
      const data: CardData = await getOgSanityClient().fetch(linkedinCardDataQuery, {
        id: 'linkedin-card-preview-no-doc',
      })
      author = settingsToAuthor(data.settings)
    } catch {
      author = null
    }
  }

  const res = await createLinkedinCardResponse({
    heading: body.heading,
    title: typeof body.title === 'string' ? body.title : undefined,
    background: typeof body.background === 'string' ? body.background : undefined,
    author,
  })
  return withHeaders(res, body.download === true)
}
