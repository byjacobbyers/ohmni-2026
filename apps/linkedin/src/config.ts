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

/** Status values that exist as pane ids in sanity/structure/linkedin-structure.ts. */
const STRUCTURE_STATUS_IDS = new Set(['idea', 'inProgress', 'readyToPost', 'published'])

export function studioEditUrl(
  documentId: string,
  documentType: string,
  status?: string | null
): string {
  const id = documentId.replace(/^drafts\./, '')
  // Prefer a direct structure pane path (LinkedIn → status list → document):
  // it routes deterministically, unlike /intent/ URLs, which rely on the
  // studio's intent resolver finding a pane and have not resolved reliably here.
  if (documentType === 'linkedinPost' && status && STRUCTURE_STATUS_IDS.has(status)) {
    return `${STUDIO_URL}/structure/linkedin;${status};${encodeURIComponent(id)}`
  }
  return `${STUDIO_URL}/intent/edit/id=${encodeURIComponent(id)};type=${encodeURIComponent(documentType)}`
}
