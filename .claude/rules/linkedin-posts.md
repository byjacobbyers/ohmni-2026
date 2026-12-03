# LinkedIn posts (off-site content + dashboard app)

LinkedIn posts are drafted in Sanity and posted **manually** (copy text,
download card, paste the post URL back). There is no LinkedIn API
integration; do not add one without being asked.

## The model

- `linkedinPost` (`sanity/schemas/documents/linkedin-post-schema.ts`) mirrors
  the old Notion Post Database: status pipeline (idea → inProgress →
  readyToPost → published), format (text / signal / image / video / carousel /
  meme / live), pillar (personal / insight / offer — content pillars, not a
  sales funnel), plain-text `body` (3,000-char LinkedIn limit, ~210-char
  "…see more" fold), then tracking fields (metrics, quality/engagement scores,
  repost flags) and `parentIdea` for repost lineage.
- `linkedinSettings` is a singleton (registered in `document.singletons` in
  `sanity.config.ts`, surfaced via `S.listItem().singleton(...)`): the author
  header on generated Signal cards — avatar, display name, company line.
- **Off-site content**: no route, no page-builder sections, no i18n, no llms
  serializer case, and `getTargetsForDocument` returns `[]` for both types on
  purpose (nothing on the site to revalidate). Keep it that way.

## Signal cards

A "Signal" is a 1080×1350 statement card (LinkedIn 4:5 portrait) matching the
old Affinity "Signals" template: author header + bold statement, highlighted
phrase in brand blue.

- Renderer: `lib/linkedin-card-response.tsx`, deliberately separate from the
  1200×630 site OG card (`lib/og-image-response.tsx`), but sharing
  `og-palette`, `og-fonts` and `renderSimpleTextForOg` (with `scale: 'signal'`).
- The `'signal'` type scale lays words out as individual flex items — Satori
  wraps whole flex children, so this is what lets a `highlight` phrase continue
  mid-line. Don't "simplify" it back to one span per child.
- On the `primary` (blue) background the highlight renders white, not brand
  blue.
- Routes: `app/api/og/linkedin/route.tsx`. GET renders by document id; POST
  renders the request payload (live form state) and is **CORS-open on
  purpose** — the dashboard app on its Sanity-hosted origin calls it. It takes
  no credentials and renders public brand imagery; don't add secrets to it.
- Studio live preview: `sanity/schemas/inputs/signal-card-input.tsx`, same
  debounced-POST pattern as `auto-share-image-input.tsx`.

## The dashboard app (`apps/linkedin/`)

Sanity App SDK app (pnpm workspace package) deployed to the org Dashboard:
pipeline list (thumbnail or format icon per row), editor with char counters
and feed preview, live Signal card preview, copy text / download PNG, tracking
fields, and a Performance view (impressions vs a trailing-median baseline,
comments, medians by pillar/format, ranked table — no pie charts).

- Dev: `pnpm --filter ohmni-linkedin-app dev` (needs `sanity login`).
  Deploy: `pnpm --filter ohmni-linkedin-app deploy`; after the first deploy,
  add the printed appId to `apps/linkedin/sanity.cli.ts` as
  `deployment: { appId, autoUpdates: true }`.
- `apps/linkedin/sanity.config.ts` is a **decoy** — the CLI resolves project
  roots by walking up to the nearest `sanity.config.*`, which would otherwise
  be the repo root (the studio). Do not delete it; it is never loaded.
- Signal statements are edited there as plain text where `==phrase==` means
  highlight (`src/lib/signal-text.ts` converts to/from portable text, keeping
  only `normal` blocks + `highlight` marks).
- The app mirrors schema constants in `src/lib/post-constants.ts`; keep them
  in sync when the schema's status/format lists change.
- Image/video uploads happen in Studio (the editor links there); the app does
  not do asset uploads in v1.
