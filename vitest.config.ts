import { defineConfig } from "vitest/config";
import path from "node:path";
import fs from "node:fs";

const envPath = path.resolve(import.meta.dirname, ".env");
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "tests/unit/**/*.test.ts",
      "tests/integration/**/*.test.ts",
      "tests/contract/**/*.test.ts",
    ],
    // Integration/contract tests share one real Postgres DB (no per-file
    // isolated database) and each resets it in beforeEach — running test
    // files in parallel lets one file's reset wipe another's in-progress
    // data. TEST-014 ("fresh DB per test") holds within a file; across
    // files it requires this instead.
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "."),
    },
  },
});
