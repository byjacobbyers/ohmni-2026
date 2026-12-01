/**
 * NOT a studio config — this app has no Studio. The file exists only so the
 * Sanity CLI resolves THIS directory as the project root: `findProjectRoot`
 * searches upward for `sanity.config.*` before it considers app roots, and
 * without this file every `sanity dev/build/deploy` run in `apps/linkedin`
 * resolves to the monorepo root's Studio instead. With the root pinned here,
 * the CLI reads `./sanity.cli.ts`, sees the `app` key, and runs in App SDK
 * mode (which never loads this file).
 */
export default {}
