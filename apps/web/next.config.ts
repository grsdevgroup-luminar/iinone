import type { NextConfig } from "next";

// One .env at the repo root serves both apps.
try {
  process.loadEnvFile("../../.env");
} catch {}

const nextConfig: NextConfig = {
  // Client uploads (10 MB per file) travel through a server action, which is
  // capped at 1 MB by default. The extra room is the multipart overhead.
  experimental: {
    serverActions: { bodySizeLimit: "11mb" },
    // With a proxy, Next truncates bodies at 10 MB by default. Keep equal to bodySizeLimit.
    proxyClientMaxBodySize: "11mb",
  },
  // Emails sent before sign-in went passwordless still link to these.
  async redirects() {
    return [
      { source: "/forgot", destination: "/login", permanent: false },
      { source: "/set-password/:token", destination: "/login", permanent: false },
    ];
  },
  // The browser only ever talks to this origin; /api/* goes on to Nest, so the
  // session cookie stays first-party.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_URL}/api/:path*` }];
  },
};

export default nextConfig;
