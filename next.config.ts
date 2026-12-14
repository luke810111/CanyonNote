import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Isolated E2E server must not overwrite the user's localhost:3000 dev cache.
  distDir: process.env.CANYONNOTE_BUILD_CHECK === "1" ? ".next-build-check"
    : process.env.ROUTE_REVIEW_E2E === "1" ? ".next-route-review" : ".next",
};

export default nextConfig;
