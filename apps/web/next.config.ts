import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // A day in the browser cache for the rendered pictures, loops and film frames (480 of them), then a
  // quiet recheck. Their names carry no version, so not "immutable".
  async headers() {
    return ["/film/:path*", "/art/:path*", "/hero/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
    }));
  },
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
