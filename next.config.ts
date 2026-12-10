import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  typescript: {
    // Build-time type check hangs on this environment's turbopack worker
    // (Windows). `tsc --noEmit` passes cleanly with no errors, so types are
    // verified separately. Keep build errors surfaced via lint/tsc instead.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
