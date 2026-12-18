import { defineConfig, devices } from "@playwright/test";

// End-to-end (system) tests: a real browser uses the whole app (website + API + MongoDB).
// They use their own ports and their own database, so they never touch your normal data.
const API_PORT = 5151;
const WEB_PORT = 5174;
const MONGO_URI = process.env.E2E_MONGO_URI ?? "mongodb://127.0.0.1:27017/smartguide-e2e";

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // Locally use the installed Google Chrome (no big download). CI installs Playwright's Chromium.
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: process.env.CI ? undefined : "chrome" } }],
  webServer: [
    {
      command: "npm run seed --prefix server && npm run dev --prefix server",
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { PORT: String(API_PORT), MONGO_URI, JWT_SECRET: "e2e-secret-at-least-16-chars", GOOGLE_CLIENT_ID: "", OPENAI_API_KEY: "", CLIENT_URL: `http://localhost:${WEB_PORT}` },
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      command: `npm run dev --prefix client -- --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      env: { VITE_API_URL: `http://127.0.0.1:${API_PORT}` },
      timeout: 120_000,
      reuseExistingServer: false,
    },
  ],
});
