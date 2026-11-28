import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  // Pasted question images are uploaded through /api/images.
  // Old SPA URLs keep working.
  async redirects() {
    return [
      { source: "/arithmetic", destination: "/tests", permanent: true },
      { source: "/settings", destination: "/grownups?tab=settings", permanent: true },
      { source: "/test/:id", destination: "/history/:id", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] },
    ];
  },
};

export default nextConfig;
