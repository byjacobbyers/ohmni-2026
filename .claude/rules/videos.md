# Videos (Remotion)

Branded videos live in `apps/video/` (pnpm workspace package `ohmni-video`), built with Remotion. They are **off-site branded documents** like email and PDF (`branded-documents.md`): brand palette + Inter, not the site's Tailwind/section/Motion stack.

The official Remotion skills are installed repo-locally (`.agents/skills/`, symlinked into `.claude/skills/`, pinned by `skills-lock.json`). **Use them for video work**: `remotion-best-practices` is the router; `remotion-markup` covers animation/markup rules, `remotion-create` new compositions, `remotion-render` rendering. Keep their version in step with the `remotion` package (both 4.0.548; bump together via `remotion-upgrade`).

## The model

- One file per video/template under `apps/video/src/compositions/`; registered in `src/Root.tsx` with id, fps, size, duration.
- Each composition exports a `zod` schema and defaults, so Remotion Studio can edit props and `--props` can override at render time.
- Colors come from `apps/video/src/lib/brand.ts`, a re-export of `lib/brand-palette.ts`. No hardcoded hex, no second palette.
- Font is Inter via `@remotion/google-fonts/Inter` — not `app/(site)/fonts.ts`.
- Feed-bound videos get a 1080×1350 (4:5) variant alongside 1920×1080, matching the Signal card frame.

## Commands

- Preview: `pnpm --filter ohmni-video dev` (Remotion Studio)
- Render: `pnpm --filter ohmni-video render <id> out/<name>.mp4`
- In Claude cloud sessions add `--browser-executable=/opt/pw-browsers/chromium`; elsewhere Remotion downloads its own headless browser.

## Don't

- Don't import from `app/`, `components/`, or `globals.css` — Remotion bundles separately and the site stack doesn't apply.
- Don't commit `apps/video/out/` (gitignored).
- Don't add a page-builder block, route, or Sanity schema for videos without being asked; rendered files are uploaded wherever they're needed (Mux, LinkedIn) manually for now.
