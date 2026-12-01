import { defineCliConfig } from 'sanity/cli'

/**
 * App SDK app config. Deploys to the org Dashboard with `pnpm deploy`
 * (requires Admin/Developer role, or SANITY_AUTH_TOKEN with "Manage SDK
 * Apps"). After the first deploy, the CLI prints an appId — add it here as
 * `deployment: { appId, autoUpdates: true }`.
 */
export default defineCliConfig({
  app: {
    organizationId: 'oglfLPmlY',
    entry: './src/App.tsx',
  },
})
