import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: ["route-review.spec.ts", "trip-activity.spec.ts"],
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  outputDir: process.env.ROUTE_REVIEW_OUTPUT_DIR ?? "test-results/route-review",
  use: { baseURL: "http://localhost:3100" },
  webServer: {
    command: "npm run dev -- --port 3100",
    url: "http://localhost:3100",
    reuseExistingServer: false,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:55441",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.ROUTE_REVIEW_ANON_KEY!,
      ROUTE_REVIEW_E2E: "1",
    },
    timeout: 120000,
  },
});
