# ohmni-video

Remotion workspace package for branded motion graphics (LinkedIn videos, promos, product statements). Videos are off-site branded documents: they use `brandPalette` hex values and Inter — never the site's Tailwind/section stack.

## Commands

All from `apps/video/` (or with `pnpm --filter ohmni-video <script>` from the root):

```bash
pnpm dev                      # Remotion Studio — preview + edit props live
pnpm render statement out/statement.mp4
pnpm still statement out/frame.png --frame=80
pnpm typecheck
```

First render on a new machine downloads Remotion's headless browser automatically. In environments with a pre-installed Chromium (e.g. Claude cloud sessions), pass `--browser-executable=/opt/pw-browsers/chromium`.

## Structure

| Path | What |
|---|---|
| `src/index.ts` | Remotion entry (`registerRoot`) |
| `src/Root.tsx` | Composition registry — every video id, size, fps, duration |
| `src/compositions/` | One file per video/template |
| `src/lib/brand.ts` | Re-export of the repo's `lib/brand-palette.ts` |
| `remotion.config.ts` | CLI config (entry point, output format) |
| `out/` | Render output, gitignored |

## Conventions

- **Palette** — import from `src/lib/brand.ts`. Don't hardcode hex; don't invent a second palette.
- **Font** — Inter via `@remotion/google-fonts/Inter` (`loadFont`), matching the brand font stack.
- **Props** — give each composition a `zod` schema + exported defaults, so props are editable in Remotion Studio and overridable at render time with `--props`.
- **Sizes** — register both 1920×1080 (site/YouTube) and 1080×1350 (LinkedIn 4:5 portrait) variants when a video is meant for the feed, mirroring the Signal card frame.
- **No site imports** — nothing from `app/`, `components/`, or `globals.css`. The only root import is `lib/brand-palette.ts`.

## Rendering with custom props

```bash
pnpm render statement out/my.mp4 --props='{"statement":"Ship the thing.","highlight":"Ship","kicker":"Ohmni"}'
```
