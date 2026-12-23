import { defineConfig } from "@playwright/test";
import tool from "./tool.json" with { type: "json" };

const baseURL = `http://127.0.0.1:${String(tool.port)}/outils/${tool.slug}/app/`;
// Local runs use Chromium only. CI also covers Firefox and WebKit.
const engines = process.env.CI
  ? (["chromium", "firefox", "webkit"] as const)
  : (["chromium"] as const);

export default defineConfig({
  testDir: "./e2e",
  // Two workers keep a 16 GB laptop responsive.
  workers: 2,
  fullyParallel: true,
  maxFailures: process.env.CI ? 0 : 5,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  use: { baseURL, trace: "retain-on-failure" },
  projects: engines.flatMap((browserName) =>
    [390, 820, 1280, 1440].map((width) => ({
      name: browserName + "-" + String(width),
      use: { browserName, viewport: { width, height: 900 } },
    })),
  ),
  webServer: { command: "npm run serve:dist", url: baseURL, reuseExistingServer: false },
});
