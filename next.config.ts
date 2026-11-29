import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // All images are pre-sized WebP (resized on upload / at build): no runtime optimiser needed (free on Cloudflare).
  images: { unoptimized: true },
};

export default nextConfig;
