import type { NextConfig } from "next";
import withBundleAnalyzer from "@next/bundle-analyzer";

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  images: {
    qualities: [100, 75],
  },
  allowedDevOrigins: ["https://figma.com"],
  // Pages that moved when the site became product-first; old links and search results keep working.
  async redirects() {
    return [
      { source: "/product", destination: "/products", permanent: true },
      { source: "/work", destination: "/partners", permanent: true },
      { source: "/startup", destination: "/contact", permanent: true },
      { source: "/drone", destination: "/services", permanent: true },
    ];
  },
};

export default bundleAnalyzer(nextConfig);
