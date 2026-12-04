import type { ConditionalPropertyCallbackContext, CurrentUser } from 'sanity'

/**
 * Role-based "simple view" for the Studio.
 *
 * Administrators see every field and tab. Every other role gets the simple
 * view: technical fields (link attributes, analytics hooks, JSON-LD) are
 * hidden, never removed, so the data they hold stays intact and the site
 * keeps reading it.
 *
 * Hiding is a UX choice, not access control. Real permissions live in the
 * project's roles on sanity.io.
 */
export const ADMIN_ROLE = 'administrator'

type UserWithRoles = Pick<CurrentUser, 'roles'> | null | undefined

export function isAdmin(user: UserWithRoles): boolean {
  return Boolean(user?.roles?.some((role) => role.name === ADMIN_ROLE))
}

type HiddenCallback = (context: ConditionalPropertyCallbackContext) => boolean

/** `hidden` for a field or group that only administrators should see. */
export const adminOnly: HiddenCallback = ({ currentUser }) => !isAdmin(currentUser)

/**
 * Admin-only on top of an existing `hidden` rule: hidden for non-admins, and
 * for admins whenever the original rule says so.
 */
export function adminOnlyAnd(hidden: HiddenCallback): HiddenCallback {
  return (context) => adminOnly(context) || hidden(context)
}
