import { defineConfig } from "@playwright/test";

const PORT = 5312;
// KROFT_URL points the same tests at the deployed site.
const baseURL = process.env.KROFT_URL || `http://localhost:${PORT}`;
const gpu = ["--mute-audio", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45000,
  workers: 1,
  use: { baseURL, launchOptions: { args: gpu } },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } },
  ],
  webServer: process.env.KROFT_URL
    ? undefined
    : { command: `npx vite --port ${PORT} --strictPort`, url: `http://localhost:${PORT}`, reuseExistingServer: true },
});
