import { defineCliConfig } from 'sanity/cli'

/**
 * App SDK app config. Deploys to the org Dashboard with `pnpm deploy`
 * (requires Admin/Developer role, or SANITY_AUTH_TOKEN with "Manage SDK
 * Apps").
 */
export default defineCliConfig({
  app: {
    organizationId: 'oglfLPmlY',
    entry: './src/App.tsx',
  },
  deployment: {
    appId: 'wh2dnht3t4bh5z9o2nlt2oir',
    autoUpdates: true,
  },
})
