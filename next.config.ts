import type { NextConfig } from "next";
import { standaloneStudioUrl } from "./lib/studio-url";

// TODO(standalone-studio): set NEXT_PUBLIC_SANITY_STUDIO_URL to the deployed
// Studio (for example https://<host>.sanity.studio) once `sanity deploy` has
// run. Until then this is null and /studio keeps serving the embedded Studio.
const studioUrl = standaloneStudioUrl(process.env.NEXT_PUBLIC_SANITY_STUDIO_URL);

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
  },
  // Standalone Studio: /studio and its deep links move to the Studio's own
  // origin, path preserved (/studio/structure/x -> <studio>/structure/x).
  async redirects() {
    if (!studioUrl) return [];
    return [
      { source: "/studio", destination: studioUrl, permanent: false },
      { source: "/studio/:path*", destination: `${studioUrl}/:path*`, permanent: false },
    ];
  },
  // First-party reverse proxy for PostHog so capture survives ad blockers.
  async rewrites() {
    return [
      // Markdown twins of every page: append .md to a URL. Home is /index.md.
      // The proxy skips dotted paths, so these never enter experiments.
      { source: "/index.md", destination: "/md/en/page/home" },
      // Decks read as text; deliberately absent from llms.txt, and /present is robots-disallowed.
      { source: "/present/:slug.md", destination: "/md/en/presentation/:slug" },
      { source: "/es/index.md", destination: "/md/es/page/home" },
      { source: "/posts/:slug.md", destination: "/md/en/post/:slug" },
      { source: "/es/posts/:slug.md", destination: "/md/es/post/:slug" },
      { source: "/es/:slug.md", destination: "/md/es/page/:slug" },
      { source: "/:slug.md", destination: "/md/en/page/:slug" },
      {
        source: "/relay-oh/static/:path*",
        destination: "https://us-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/relay-oh/array/:path*",
        destination: "https://us-assets.i.posthog.com/array/:path*",
      },
      {
        source: "/relay-oh/:path*",
        destination: "https://us.i.posthog.com/:path*",
      },
    ];
  },
  // PostHog API paths use trailing slashes; Next would otherwise redirect them.
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
