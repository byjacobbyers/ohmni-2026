import { describe, expect, it } from 'vitest'
import {
  generateArticleJsonLd,
  generateOrganizationJsonLd,
  generateWebPageJsonLd,
  generateWebSiteJsonLd,
  type SiteType,
} from './seo'

type Node = Record<string, unknown>

describe('JSON-LD', () => {
  it('links the site, page and article nodes to the one Organization', () => {
    const orgRef = { '@id': 'https://example.com/#organization' }
    const site = generateWebSiteJsonLd(null)
    const page = generateWebPageJsonLd({ title: 'About', url: '/about' }) as Node
    const service = generateWebPageJsonLd({
      title: 'AI search',
      url: '/ai-search',
      jsonLd: { pageType: 'Service' },
    }) as Node

    expect(generateOrganizationJsonLd({ title: 'Ohmni' })['@id']).toBe(orgRef['@id'])
    expect(generateOrganizationJsonLd(null)['@id']).toBe(orgRef['@id'])
    expect(site.publisher).toEqual(orgRef)
    expect(page.isPartOf).toEqual({ '@id': site['@id'] })
    expect(service.provider).toEqual(orgRef)
    expect(generateArticleJsonLd({ title: 'Post', url: '/posts/a' }).publisher).toEqual(orgRef)
  })

  it('serves the logo in its own shape, not cropped to a strip', () => {
    // Same shape the site query returns: the dereferenced asset with _id and url
    const asset = {
      _id: 'image-abc123-800x800-png',
      url: 'https://cdn.sanity.io/images/test/production/abc123-800x800.png',
    }
    const org = generateOrganizationJsonLd({ organizationJsonLd: { logo: { asset } } } as SiteType)
    const logoUrl = (org.logo as { url: string }).url
    expect(logoUrl).toMatch(/[?&]w=600/)
    expect(logoUrl).not.toMatch(/[?&](h|rect)=/)
  })
})
