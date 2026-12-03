import { PROJECT_ID, DATASET } from '../config'

/**
 * Builds a Sanity CDN URL straight from an image asset `_ref`
 * (`image-<hash>-<WxH>-<ext>`), so list rows don't need a dereferencing query.
 */
export function imageUrlFromRef(
  ref: string | null | undefined,
  size = 96
): string | null {
  if (!ref) return null
  const match = /^image-([A-Za-z0-9]+)-(\d+x\d+)-([a-z0-9]+)$/.exec(ref)
  if (!match) return null
  const [, hash, dims, ext] = match
  return `https://cdn.sanity.io/images/${PROJECT_ID}/${DATASET}/${hash}-${dims}.${ext}?w=${size}&h=${size}&fit=crop&auto=format`
}
