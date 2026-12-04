import { defineQuery } from 'next-sanity'

/**
 * Minimal fetch for `/api/og/linkedin`: one LinkedIn post by id plus the
 * `linkedinSettings` singleton (Signal card author header). `$id` may be a
 * published or draft id; the route passes both forms and takes the draft
 * when the client's perspective exposes it.
 */
export const linkedinCardDataQuery = defineQuery(`{
  "doc": *[_type == "linkedinPost" && _id in [$id, "drafts." + $id]] | order(_updatedAt desc) [0] {
    title,
    signalCard { heading, background }
  },
  "settings": *[_id in ["linkedinSettings", "drafts.linkedinSettings"]] | order(_updatedAt desc) [0] {
    displayName,
    companyLine,
    avatar { ..., asset-> { _id, url } }
  }
}`)
