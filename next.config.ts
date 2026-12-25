import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // Off for Cloudflare: OpenNext does not fully support Cache Components yet.
  cacheComponents: false,
  turbopack: {
    rules: {
      // Keep Tailwind's transform scoped to the global stylesheet so that
      // Next.js can still apply its built-in CSS Module handling elsewhere.
      "app/globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
