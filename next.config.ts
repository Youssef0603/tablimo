import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // All images are pre-sized WebP (resized on upload / at build): no runtime optimiser needed (free on Cloudflare).
  images: { unoptimized: true },
  // Development-only badge: keep it away from the admin sidebar.
  devIndicators: { position: "bottom-right" },
};

export default nextConfig;
