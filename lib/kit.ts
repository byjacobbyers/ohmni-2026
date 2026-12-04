import type { Lead } from '@/lib/lead'

const KIT_BASE = 'https://api.kit.com/v4'

/** Every Kit subscriber created by the site carries this tag. */
export const KIT_LEAD_TAG = 'lead'
/** One tag per CMS form, so a Kit automation can start from a specific form. */
export const kitFormTag = (formName: string) => `form:${formName}`

async function kitRequest<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${KIT_BASE}${path}`, {
    method: 'POST',
    headers: {
      // Kit rejects API keys sent as a Bearer token; this header is the only way in.
      'X-Kit-Api-Key': process.env.KIT_API_KEY!,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    throw new Error(`Kit ${path} failed: ${res.status} ${await res.text()}`)
  }
  return (await res.json()) as T
}

/**
 * Adds an opted-in lead to Kit and tags them, so Kit automations can start
 * from the tag. Key unset -> no-op, like every other worker in the pipeline.
 *
 * Kit differs from an event-based tool in three ways this function absorbs:
 * - Every subscriber is mailable, so only leads who ticked the marketing
 *   opt-in are sent. Everyone else stays in the CRM only.
 * - There are no custom events. A tag is the trigger: `lead` on everyone,
 *   `form:<formName>` per form.
 * - Custom fields and tags must exist before use. Kit's create endpoints
 *   return the existing one when the name is taken, so they are called every
 *   time and a new CMS form needs no setup in Kit.
 *
 * Every call is idempotent, so an Inngest retry of the whole step is safe.
 *
 * @param attioRecordId Stored as a custom field. Kit keys people on email
 *   only, so this is the hop back to the CRM record, not an identity.
 */
export async function syncLeadToKit(lead: Lead, attioRecordId?: string) {
  if (!process.env.KIT_API_KEY) return { skipped: 'KIT_API_KEY not set' }
  if (lead.marketingOptIn !== true) return { skipped: 'No marketing opt-in' }

  const wanted: Array<[label: string, value: string | undefined]> = [
    ['Language', lead.lang],
    ['Attio Record ID', attioRecordId],
  ]
  const fields: Record<string, string> = {}
  for (const [label, value] of wanted) {
    if (!value) continue
    const { custom_field } = await kitRequest<{ custom_field: { key: string } }>(
      '/custom_fields',
      { label }
    )
    fields[custom_field.key] = value
  }

  const [firstName] = lead.name.trim().split(/\s+/)
  const { subscriber } = await kitRequest<{ subscriber: { id: number } }>('/subscribers', {
    email_address: lead.email,
    first_name: firstName,
    ...(Object.keys(fields).length > 0 && { fields }),
  })

  const tags = [KIT_LEAD_TAG, ...(lead.formName ? [kitFormTag(lead.formName)] : [])]
  for (const name of tags) {
    const { tag } = await kitRequest<{ tag: { id: number } }>('/tags', { name })
    await kitRequest(`/tags/${tag.id}/subscribers`, { email_address: lead.email })
  }

  return { subscriberId: subscriber.id, tags }
}
