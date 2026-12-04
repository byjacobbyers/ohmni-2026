import { getPublicSiteUrl } from '@/lib/site-url'

/**
 * How the Studio reaches the Next app.
 *
 * Embedded, the Studio is the app's own `/studio` route, so relative URLs
 * work. Standalone (`sanity dev` / `sanity build` / `sanity deploy`), it runs
 * on its own origin and every call into the app has to be absolute.
 * `SANITY_STUDIO_STANDALONE` is injected by `sanity.cli.ts`, so it is only
 * ever true in a bundle the Sanity CLI built.
 */
export const isStandaloneStudio = process.env.SANITY_STUDIO_STANDALONE === 'true'

/** Origin of the site the Studio previews and calls (no trailing slash). */
export const siteOrigin =
  process.env.SANITY_STUDIO_PREVIEW_ORIGIN?.replace(/\/+$/, '') || getPublicSiteUrl()

/** Studio base path: the root of its own origin when standalone. */
export const studioBasePath = isStandaloneStudio ? '/' : '/studio'

/** URL of an app path (`/api/...`) as seen from the Studio. */
export function appUrl(path: string): string {
  return isStandaloneStudio ? `${siteOrigin}${path}` : path
}

/**
 * Origin for app endpoints called from Studio inputs. Embedded, the tab's
 * own origin is the app. Standalone, it is the site origin.
 */
export function appOriginInBrowser(): string {
  return isStandaloneStudio ? siteOrigin : window.location.origin.replace(/\/+$/, '')
}
