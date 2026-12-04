/**
 * This configuration file lets you run `$ sanity [command]` in this folder
 * Go to https://www.sanity.io/docs/cli to learn more.
 **/
import { defineCliConfig } from 'sanity/cli'

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET

/**
 * Public values the Studio code reads through `process.env`. Next inlines
 * `NEXT_PUBLIC_*` for the embedded Studio; the standalone bundle (Vite) only
 * knows `SANITY_STUDIO_*`, so they are injected here at build time. Public
 * values only: never add a token or secret to this list.
 */
const STUDIO_PUBLIC_ENV = [
  'NEXT_PUBLIC_SANITY_PROJECT_ID',
  'NEXT_PUBLIC_SANITY_DATASET',
  'NEXT_PUBLIC_SANITY_API_VERSION',
  'NEXT_PUBLIC_SITE_URL',
  'NEXT_PUBLIC_LOCAL_URL',
] as const

const studioDefine = {
  // Marks a bundle built by the Sanity CLI; see sanity/studio-site.ts.
  'process.env.SANITY_STUDIO_STANDALONE': JSON.stringify('true'),
  ...Object.fromEntries(
    STUDIO_PUBLIC_ENV.map((key) => [
      `process.env.${key}`,
      process.env[key] === undefined ? 'undefined' : JSON.stringify(process.env[key]),
    ])
  ),
}

export default defineCliConfig({
  api: { projectId, dataset },
  // TODO(standalone-studio): choose the hostname for `sanity deploy`
  // (<studioHost>.sanity.studio) and set SANITY_STUDIO_HOST, or hardcode it
  // here. Unset, the CLI asks on the first deploy.
  studioHost: process.env.SANITY_STUDIO_HOST || undefined,
  // TODO(standalone-studio): after the first deploy, add the printed appId:
  // deployment: { appId: '<appId>', autoUpdates: true },
  deployment: { autoUpdates: true },
  vite: (config) => ({
    ...config,
    define: { ...config.define, ...studioDefine },
  }),
  typegen: {
    path: './sanity/queries/**/*.{ts,tsx}',
    schema: './schema.json',
    generates: './sanity.types.ts',
    // defineLive's sanityFetch doesn't use @sanity/client overloads; we type fetches explicitly.
    overloadClientMethods: false,
  },
})
