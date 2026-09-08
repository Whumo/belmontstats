import { defineConfig, devices } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

const envPath = path.resolve(import.meta.dirname, ".env");
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

export default defineConfig({
  testDir: "./tests/e2e",
  // Specs seed/reset the same live DB the dev server writes to (no
  // per-test isolated database) — parallel spec files would clobber each
  // other's data, same reasoning as vitest.config.ts's fileParallelism.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
  },
});
