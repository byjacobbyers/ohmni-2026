# Standalone Studio

One `sanity.config.ts`, two hosts: the Studio embedded at `/studio` in the
Next app, and the standalone Studio the Sanity CLI builds (`pnpm studio:dev`,
`pnpm studio:build`, `sanity deploy`).

- **`sanity/studio-site.ts` is the switch.** `isStandaloneStudio` is true only
  in a bundle the CLI built (`sanity.cli.ts` injects the flag). It sets the
  base path (`/` standalone, `/studio` embedded) and decides whether calls
  into the app are relative or absolute.
- **Studio code never calls the app with a bare relative URL.** Use
  `appUrl('/api/...')` or `appOriginInBrowser()`. A relative fetch works
  embedded and 404s on the Studio's own origin.
- **Env in the standalone bundle.** Vite only exposes `SANITY_STUDIO_*`. The
  `NEXT_PUBLIC_*` values the Studio reads are listed in `STUDIO_PUBLIC_ENV` in
  `sanity.cli.ts` and injected at build time. Public values only; never a
  token.
- **`NEXT_PUBLIC_SANITY_STUDIO_URL` turns it on for the app.** Set to a
  standalone URL, `/studio` redirects there (path preserved) and that exact
  origin may call `/api/translate` and `/api/og/preview` cross-origin
  (`lib/studio-url.ts`). Unset, or pointing at `/studio`, nothing changes.
  Never answer those routes with a wildcard origin.
- A new app endpoint called from Studio needs `withStudioCors` and an
  `OPTIONS` handler using `studioPreflight`, or it fails only in the
  standalone Studio.
- Deploying, CORS origins on sanity.io and Vercel env vars are manual steps.
  Do not run `sanity deploy` from an agent session without being asked.
