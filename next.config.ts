import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cloudflare OpenNext does not fully support Next.js Cache Components yet.
  // Keep the existing Turbopack CSS rule and use standard rendering for now.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
