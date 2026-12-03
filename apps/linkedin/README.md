# LinkedIn Posts — Sanity dashboard app

App SDK app for drafting LinkedIn posts, generating Signal cards, and tracking
performance — the Sanity replacement for the Notion Post Database.

What it does:

- **Pipeline** — posts grouped by status (Idea → In Progress → Ready To Post →
  Published), create/delete, publish.
- **Editor** — title, status, format, pillar, post body with the 3,000-char
  limit and ~210-char "…see more" fold, copy-to-clipboard.
- **Signal cards** — edit the statement as plain text (`==phrase==` =
  brand-blue highlight), pick a background, see the live 1080×1350 render from
  the site's `/api/og/linkedin`, download the PNG.
- **Tracking** — post URL, dates, impressions/likes/comments, engagement and
  quality scores, repost flags.
- **Performance** — impressions per post against a trailing-median baseline,
  comments per post, median impressions by pillar and format, and a ranked
  table. Medians, not means: one outlier shouldn't rewrite the story.

Posting is manual by design: copy the text, download the card, post on
LinkedIn, paste the post URL back.

## Develop

```sh
pnpm --filter ohmni-linkedin-app dev
```

Requires `sanity login` (or `SANITY_AUTH_TOKEN`). The CLI prints a dashboard
URL that loads the local app. Live card previews hit the production site by
default; point them at a local Next dev server with
`SANITY_APP_SITE_URL=http://localhost:3000`.

## Deploy

```sh
pnpm --filter ohmni-linkedin-app deploy
```

Needs the Admin/Developer role (or an org token with "Manage SDK Apps").
After the **first** deploy, copy the printed appId into `sanity.cli.ts`:

```ts
deployment: { appId: '<printed id>', autoUpdates: true }
```

## Configuration

`SANITY_APP_*` env vars are embedded at build time (never put secrets in
them). All have working defaults in `src/config.ts`:

| Var | Default |
| --- | --- |
| `SANITY_APP_PROJECT_ID` | `cekzwx7i` |
| `SANITY_APP_DATASET` | `production` |
| `SANITY_APP_SITE_URL` | `https://www.ohmni.tech` |
| `SANITY_APP_STUDIO_URL` | `<site>/studio` |

## Gotchas

- `sanity.config.ts` here is a decoy that pins the CLI's project-root
  resolution to this folder (otherwise it finds the repo-root Studio). Keep it.
- The Signal author header (avatar/name/company) comes from the
  `linkedinSettings` singleton — edit it in Studio under LinkedIn → LinkedIn
  Settings.
- Image/video files are uploaded in Studio ("Open in Studio" button); the app
  edits everything else.
