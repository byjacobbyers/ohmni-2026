import { ImageResponse } from 'next/og'
import { loadOgFonts } from '@/lib/og-fonts'
import { OG_BRAND_PRIMARY, ogSurfaceColors, normalizeOgSurface } from '@/lib/og-palette'
import { renderSimpleTextForOg, titleAsSimpleTextH2, hasPortableHeading } from '@/lib/og-simple-text'
import { cleanStega } from '@/lib/stega'

/**
 * LinkedIn Signal card: 1080×1350 portrait (4:5, LinkedIn's preferred feed
 * ratio) matching the Signals template — author header (round avatar, name,
 * muted company line) above one bold statement whose highlighted phrase
 * renders in brand blue.
 *
 * Deliberately separate from `createOgImageResponse` (1200×630 site share
 * cards with the brand footer): different canvas, header instead of footer,
 * no redirect-to-upload behavior.
 */

export const LINKEDIN_CARD_WIDTH = 1080
export const LINKEDIN_CARD_HEIGHT = 1350

export type LinkedinCardAuthor = {
  name?: string
  company?: string
  /** Absolute URL (Sanity CDN). Rendered as a 104px circle. */
  avatarUrl?: string | null
}

export type CreateLinkedinCardOptions = {
  /** `signalCard.heading` portable text; falls back to `title` as a plain statement. */
  heading?: unknown
  /** Plain-string fallback when the portable heading is empty. */
  title?: string
  background?: string | null
  author?: LinkedinCardAuthor | null
}

function resolveHeading(heading: unknown, title: string | undefined): unknown {
  if (hasPortableHeading(heading)) return heading
  const text = cleanStega(title || '').trim()
  if (!text) return null
  // Statement scale comes from the 'signal' type scale, so a plain block is right here.
  return titleAsSimpleTextH2(text).map((block) => ({ ...block, style: 'normal' }))
}

export async function createLinkedinCardResponse({
  heading,
  title,
  background,
  author,
}: CreateLinkedinCardOptions): Promise<ImageResponse> {
  const surface = normalizeOgSurface(background ?? 'black')
  const colors = ogSurfaceColors(surface)
  // Brand blue vanishes on the primary surface; highlighted phrases flip to white there.
  const highlightColor = surface === 'primary' ? '#ffffff' : OG_BRAND_PRIMARY

  const statement = renderSimpleTextForOg(resolveHeading(heading, title), {
    color: colors.color,
    maxChars: 220,
    scale: 'signal',
    highlightColor,
  })

  const name = cleanStega(author?.name || '')
  const company = cleanStega(author?.company || '')
  const avatarUrl = author?.avatarUrl || null

  const loaded = await loadOgFonts()
  const fonts = loaded.length > 0 ? loaded : undefined

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '96px 88px',
          background: colors.background,
          color: colors.color,
          fontFamily: 'Roboto',
        }}
      >
        {/* Content sits slightly above center, like the Signals template. */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            marginBottom: 160,
          }}
        >
          {(name || company || avatarUrl) ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 28,
                marginBottom: 44,
              }}
            >
              {avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element -- OG ImageResponse requires img URL */
                <img
                  src={avatarUrl}
                  alt=""
                  width={104}
                  height={104}
                  style={{ borderRadius: 9999, objectFit: 'cover', flexShrink: 0 }}
                />
              ) : null}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {name ? (
                  <span style={{ fontSize: 36, fontWeight: 700, lineHeight: 1.1 }}>{name}</span>
                ) : null}
                {company ? (
                  <span style={{ fontSize: 26, fontWeight: 400, lineHeight: 1.1, opacity: 0.65 }}>
                    {company}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}
          <div style={{ display: 'flex' }}>{statement}</div>
        </div>
      </div>
    ),
    {
      width: LINKEDIN_CARD_WIDTH,
      height: LINKEDIN_CARD_HEIGHT,
      ...(fonts ? { fonts } : {}),
    }
  )
}
