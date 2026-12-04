import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { syncLeadToKit } from '@/lib/kit'
import type { Lead } from '@/lib/lead'

const lead: Lead = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  lang: 'es',
  formName: 'free-audit',
  marketingOptIn: true,
  submittedAt: '2026-12-04T12:00:00.000Z',
}

type Call = { path: string; body: Record<string, unknown>; headers: Record<string, string> }

function mockKit(overrides: Record<string, () => Response> = {}) {
  const calls: Call[] = []
  let nextId = 1
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    const path = url.replace('https://api.kit.com/v4', '')
    const body = JSON.parse(init.body as string)
    calls.push({ path, body, headers: init.headers as Record<string, string> })
    if (overrides[path]) return overrides[path]()
    if (path === '/custom_fields') {
      const key = String(body.label).toLowerCase().replace(/\s+/g, '_')
      return Response.json({ custom_field: { id: nextId++, key, label: body.label } })
    }
    if (path === '/subscribers') return Response.json({ subscriber: { id: 42 } }, { status: 201 })
    if (path === '/tags') return Response.json({ tag: { id: nextId++, name: body.name } })
    return Response.json({ subscriber: { id: 42 } }, { status: 201 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return { calls, fetchMock }
}

describe('syncLeadToKit', () => {
  beforeEach(() => {
    vi.stubEnv('KIT_API_KEY', 'kit_test')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('skips without an API key', async () => {
    vi.stubEnv('KIT_API_KEY', '')
    const { fetchMock } = mockKit()
    expect(await syncLeadToKit(lead)).toEqual({ skipped: 'KIT_API_KEY not set' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([false, undefined])('skips a lead with marketingOptIn %s', async (marketingOptIn) => {
    const { fetchMock } = mockKit()
    expect(await syncLeadToKit({ ...lead, marketingOptIn })).toEqual({
      skipped: 'No marketing opt-in',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('creates the subscriber before tagging, with fields keyed as Kit returned them', async () => {
    const { calls } = mockKit()
    const result = await syncLeadToKit(lead, 'rec_123')

    expect(calls.map((c) => c.path)).toEqual([
      '/custom_fields',
      '/custom_fields',
      '/subscribers',
      '/tags',
      '/tags/3/subscribers',
      '/tags',
      '/tags/4/subscribers',
    ])
    expect(calls[2].body).toEqual({
      email_address: 'ada@example.com',
      first_name: 'Ada',
      fields: { language: 'es', attio_record_id: 'rec_123' },
    })
    expect(calls.filter((c) => c.path === '/tags').map((c) => c.body.name)).toEqual([
      'lead',
      'form:free-audit',
    ])
    expect(calls[4].body).toEqual({ email_address: 'ada@example.com' })
    expect(calls.every((c) => c.headers['X-Kit-Api-Key'] === 'kit_test')).toBe(true)
    expect(result).toEqual({ subscriberId: 42, tags: ['lead', 'form:free-audit'] })
  })

  it('sends no fields and only the lead tag when there is nothing more to say', async () => {
    const { calls } = mockKit()
    await syncLeadToKit({ ...lead, lang: undefined, formName: undefined })

    expect(calls.map((c) => c.path)).toEqual(['/subscribers', '/tags', '/tags/1/subscribers'])
    expect(calls[0].body).toEqual({ email_address: 'ada@example.com', first_name: 'Ada' })
  })

  it('throws with status and body so Inngest retries and the alert is readable', async () => {
    mockKit({
      '/subscribers': () =>
        Response.json({ errors: ['Email address is invalid'] }, { status: 422 }),
    })
    await expect(syncLeadToKit(lead)).rejects.toThrow(
      /Kit \/subscribers failed: 422 .*Email address is invalid/
    )
  })
})
