import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /** Standalone tracing keeps the production image small (no full node_modules copy). */
  output: "standalone",
  experimental: { cpus: 1, serverActions: { bodySizeLimit: "12mb" } },
  // Serve static UI images directly. Private scans go through the document pipeline.
  images: { unoptimized: true },
};

export default nextConfig;
