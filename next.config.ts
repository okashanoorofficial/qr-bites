import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // better-sqlite3 is a native Node module; keep it (and the Prisma driver
  // adapter that loads it) out of the bundler so Next loads them natively.
  serverExternalPackages: [
    "better-sqlite3",
    "@prisma/adapter-better-sqlite3",
    "@prisma/client",
  ],
  images: {
    // Menu photos are remote URLs by design (editable in Admin → Menu).
    // Only the Unsplash host used by the seed data is allowed.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
