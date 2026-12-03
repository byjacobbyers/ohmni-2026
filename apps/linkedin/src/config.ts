/**
 * App configuration. `SANITY_APP_*` env vars are embedded at build time by
 * `sanity build`/`sanity deploy`; the fallbacks match the Ohmni production
 * setup so a plain deploy works with no env at all.
 */

export const PROJECT_ID = process.env.SANITY_APP_PROJECT_ID || 'cekzwx7i'
export const DATASET = process.env.SANITY_APP_DATASET || 'production'

/** Next site that serves /api/og/linkedin (the Signal card renderer). */
export const SITE_URL = (process.env.SANITY_APP_SITE_URL || 'https://www.ohmni.tech').replace(
  /\/+$/,
  ''
)

export const CARD_ENDPOINT = `${SITE_URL}/api/og/linkedin`

/** Studio base for "Open in Studio" deep links (intent URLs). */
export const STUDIO_URL = (process.env.SANITY_APP_STUDIO_URL || `${SITE_URL}/studio`).replace(
  /\/+$/,
  ''
)

export function studioEditUrl(documentId: string, documentType: string): string {
  const id = documentId.replace(/^drafts\./, '')
  return `${STUDIO_URL}/intent/edit/id=${encodeURIComponent(id)};type=${encodeURIComponent(documentType)}/`
}
