import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // The home hero is a full-screen photo: AVIF first (about a third smaller than WebP here), WebP as fallback.
    formats: ["image/avif", "image/webp"],
    qualities: [70, 75],
  },
  experimental: {
    // Styles arrive with the HTML instead of as render-blocking <link> requests (~1.1 s of mobile LCP
    // in a 4x-CPU / Slow 4G trace). The CSS is small (~29 KB gzipped for the whole site).
    inlineCss: true,
  },
};

export default nextConfig;
