# Studio simple view (role-based hiding)

Administrators see every field, tab and tool. Every other role gets the
simple view. The helpers live in `sanity/schemas/lib/roles.ts`:

- `adminOnly` as the `hidden` of a field or a group.
- `adminOnlyAnd(rule)` when the field already has a `hidden` rule.
- `isAdmin(currentUser)` anywhere else (for example `tools` in
  `sanity.config.ts`).

## Rules

- **Hide, never remove.** A field that holds data keeps its name and type.
  The site still reads hidden fields; only the form changes.
- **Hide the group and its fields.** Set `hidden: adminOnly` on the group
  definition and on each field in it, so the tab and the "All fields" view
  agree.
- **This is UX, not access control.** A hidden field is still writable
  through the API. Permissions belong in the project's roles on sanity.io.
- Admin-only today: the Attributes, Analytics and Advanced tabs on `route`
  and `linkWithRoute`, the JSON-LD tab on page, post and event, and the
  Vision tool.
- A new technical field (tracking hooks, raw attributes, structured data
  overrides) should be admin-only by default. Editorial fields should not.
