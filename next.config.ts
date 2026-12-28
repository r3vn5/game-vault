import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // OpenNext on Cloudflare Workers does not yet fully support Cache Components.
  // Keep standard rendering enabled for reliable Worker runtime compatibility.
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
