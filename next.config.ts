import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Silence the multi-lockfile workspace-root inference warning (this prototype is the root).
  turbopack: { root: __dirname },
};

export default nextConfig;
