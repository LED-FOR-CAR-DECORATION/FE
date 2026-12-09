import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";

const ROOT = path.resolve("e2e-report/user-guide");

/** Chụp một bước hướng dẫn: `flow` là thư mục luồng, `name` đã gồm số thứ tự (vd. "03-gio-hang"). */
export function guideShooter(page: Page, flow: string) {
  const dir = path.join(ROOT, flow);
  mkdirSync(dir, { recursive: true });
  return async (name: string, options: { full?: boolean } = {}) => {
    // Chờ ngắn: trang có bộ đếm hoặc ảnh chậm không bao giờ "yên mạng", nên không chờ vô hạn.
    await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => undefined);
    await page.waitForFunction(() => [...document.images].every((image) => image.complete), undefined, { timeout: 8000 }).catch(() => undefined);
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 2000))])).catch(() => undefined);
    await page.screenshot({ path: path.join(dir, `${name}.png`), animations: "disabled", fullPage: options.full ?? false });
  };
}
