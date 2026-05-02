import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 16: Turbopack is the default bundler
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
