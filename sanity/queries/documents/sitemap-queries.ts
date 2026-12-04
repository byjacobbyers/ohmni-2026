import { defineQuery } from 'next-sanity'

/**
 * Page slugs that are not standalone indexable routes under /[slug]:
 * home → /, posts → /posts, events → /events; quiz and resources are embedded elsewhere.
 * Shared by sitemap.ts and [slug]/page.tsx generateStaticParams.
 */
export const EXCLUDED_PAGE_SLUGS = [
  'home',
  'posts',
  'events',
  'past-events',
  'quiz',
  'resources',
]

/** Lightweight slug + updatedAt only (sitemap / SEO). */
export const pagesSitemapQuery = defineQuery(`*[_type == "page" && defined(slug.current) && seo.noIndex != true] {
  "slug": slug.current,
  "language": coalesce(language, "en"),
  _updatedAt
}`)

export const eventsSitemapQuery = defineQuery(`*[_type == "event" && defined(slug.current)] {
  "slug": slug.current,
  _updatedAt
}`)

export const postsSitemapQuery = defineQuery(`*[_type == "post" && defined(slug.current)] {
  "slug": slug.current,
  "language": coalesce(language, "en"),
  _updatedAt
}`)
