import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      { source: "/milano", destination: "/cities/milano", permanent: false },
      { source: "/milano/:local", destination: "/cities/milano/:local", permanent: false },
      { source: "/cities/milano/itinerary-1", destination: "/cities/milano/itinerario", permanent: true },
    ];
  },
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
