import { defineConfig } from "@playwright/test";

// Preconditions: Postgres up (`docker compose up -d`), seeded (`pnpm db:push && pnpm db:seed`).
// Reuses an already-running dev server when present.
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: 0,
  workers: 1, // tests mutate shared seeded state; run serially
  use: {
    baseURL: "http://localhost:3000",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "pnpm dev",
    port: 3000,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
