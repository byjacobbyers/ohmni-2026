import { describe, expect, it } from 'vitest'
import type { ConditionalPropertyCallbackContext } from 'sanity'
import { adminOnly, adminOnlyAnd, isAdmin } from '@/sanity/schemas/lib/roles'

const user = (...names: string[]) => ({
  roles: names.map((name) => ({ name, title: name })),
})

const context = (roles: string[] | null, parent?: unknown) =>
  ({
    currentUser: roles ? user(...roles) : null,
    parent,
    document: undefined,
    value: undefined,
  }) as unknown as ConditionalPropertyCallbackContext

describe('isAdmin', () => {
  it('is true only for the administrator role', () => {
    expect(isAdmin(user('administrator'))).toBe(true)
    expect(isAdmin(user('editor', 'administrator'))).toBe(true)
    expect(isAdmin(user('editor'))).toBe(false)
    expect(isAdmin(user())).toBe(false)
  })

  it('treats a missing user as not admin', () => {
    expect(isAdmin(null)).toBe(false)
    expect(isAdmin(undefined)).toBe(false)
  })
})

describe('adminOnly', () => {
  it('hides for every role but administrator', () => {
    expect(adminOnly(context(['administrator']))).toBe(false)
    expect(adminOnly(context(['editor']))).toBe(true)
    expect(adminOnly(context(null))).toBe(true)
  })
})

describe('adminOnlyAnd', () => {
  const externalOnly = adminOnlyAnd(
    ({ parent }) => (parent as { linkType?: string })?.linkType !== 'external'
  )

  it('keeps the original rule for administrators', () => {
    expect(externalOnly(context(['administrator'], { linkType: 'external' }))).toBe(false)
    expect(externalOnly(context(['administrator'], { linkType: 'page' }))).toBe(true)
  })

  it('always hides for other roles', () => {
    expect(externalOnly(context(['editor'], { linkType: 'external' }))).toBe(true)
  })
})
