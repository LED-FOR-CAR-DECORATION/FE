import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

/**
 * Test UI blackbox: chạy bản đã build trong Chromium, chụp ảnh từng bước cho báo cáo nghiệm thu.
 * Chạy: `npm run e2e` rồi mở e2e-report/acceptance/index.html. Xem docs/testing.md.
 */
export default defineConfig({
  testDir: "./e2e/specs",
  outputDir: "./e2e-report/artifacts",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "e2e-report/html", open: "never" }],
    ["./e2e/reporters/acceptance.ts", { outputDir: "e2e-report/acceptance" }],
  ],
  use: {
    baseURL: BASE_URL,
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
    // Chữ chạy trên bảng LED đứng yên khi giảm chuyển động, nên ảnh chụp ổn định.
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 768 } } },
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
