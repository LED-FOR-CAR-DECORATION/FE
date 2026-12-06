import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

/**
 * Chụp ảnh màn hình cho tài liệu hướng dẫn sử dụng (Report 6). Không phải bộ test nghiệm thu:
 * dữ liệu giả lập, ảnh lưu ở e2e-report/user-guide/<luồng>/. Chạy: `npm run guide`.
 */
export default defineConfig({
  testDir: "./e2e/guides",
  testMatch: "**/*.guide.ts",
  outputDir: "./e2e-report/guide-artifacts",
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "guide", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
  webServer: { command: `npm run start -- -p ${PORT}`, url: BASE_URL, reuseExistingServer: true, timeout: 120_000 },
});
