/** Mirrors `sanity/schemas/documents/linkedin-post-schema.ts` in the main repo. */

export const STATUSES = [
  { title: 'Idea', value: 'idea' },
  { title: 'In Progress', value: 'inProgress' },
  { title: 'Ready To Post', value: 'readyToPost' },
  { title: 'Published', value: 'published' },
] as const

export type Status = (typeof STATUSES)[number]['value']

export const FORMATS = [
  { title: 'Text', value: 'text' },
  { title: 'Signal', value: 'signal' },
  { title: 'Image', value: 'image' },
  { title: 'Video', value: 'video' },
  { title: 'Carousel', value: 'carousel' },
  { title: 'Meme', value: 'meme' },
  { title: 'Live', value: 'live' },
] as const

export const PILLARS = [
  { title: 'Personal', value: 'personal' },
  { title: 'Insight', value: 'insight' },
  { title: 'Offer', value: 'offer' },
] as const

/** LinkedIn truncates the feed preview around here ("…see more"). */
export const HOOK_CHARS = 210
/** LinkedIn hard limit for post body text. */
export const MAX_CHARS = 3000

export const DOCUMENT_TYPE = 'linkedinPost'
export const SETTINGS_ID = 'linkedinSettings'

export function statusTitle(value: string | undefined): string {
  return STATUSES.find((s) => s.value === value)?.title || value || ''
}

export function formatTitle(value: string | undefined): string {
  return FORMATS.find((f) => f.value === value)?.title || value || ''
}
