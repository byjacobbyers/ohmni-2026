import { useDocumentProjection } from '@sanity/sdk-react'
import { SETTINGS_ID } from './post-constants'

export type Author = {
  name?: string
  company?: string
  avatarUrl?: string | null
}

/**
 * Signal card author header from the `linkedinSettings` singleton.
 * Call inside <Suspense>.
 */
export function useAuthor(): Author {
  const { data } = useDocumentProjection<{
    displayName: string | null
    companyLine: string | null
    avatarUrl: string | null
  }>({
    documentId: SETTINGS_ID,
    documentType: 'linkedinSettings',
    projection: `{ displayName, companyLine, "avatarUrl": avatar.asset->url }`,
  })

  return {
    name: data?.displayName || undefined,
    company: data?.companyLine || undefined,
    avatarUrl: data?.avatarUrl ? `${data.avatarUrl}?w=208&h=208&fit=crop` : null,
  }
}
