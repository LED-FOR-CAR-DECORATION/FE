import { expect, test as base, type Page } from "@playwright/test";
import { MockApi } from "./mockApi";

export interface StepOptions {
  /** Chụp cả trang thay vì chỉ phần đang thấy. */
  full?: boolean;
}

export type StepFn = <T = void>(title: string, action?: () => Promise<T>, options?: StepOptions) => Promise<T>;

interface Fixtures {
  /** Cách xử lý request tới API dev: `mock` (mặc định, chặn hết), `store` (cho đọc cửa hàng thật), `lenient` (GET trả danh sách trống), `real` (đi thẳng tới API dev, chỉ dùng cho đăng nhập thật). */
  apiMode: "mock" | "store" | "lenient" | "real";
  api: MockApi;
  /** Chạy một bước rồi chụp màn hình, gắn vào báo cáo nghiệm thu. */
  step: StepFn;
}

export const test = base.extend<Fixtures>({
  apiMode: ["mock", { option: true }],

  // Tự chạy với mọi test để không có request nào lọt tới server dev ngoài ý muốn.
  api: [
    async ({ page, apiMode }, use) => {
      const api = new MockApi(page, { publicStore: apiMode === "store", emptyLists: apiMode === "lenient" });
      if (apiMode !== "real") await api.install();
      await use(api);
      expect(api.unmocked, "Có request tới API chưa được giả lập: thêm api.on(...) cho các đường dẫn này").toEqual([]);
    },
    { auto: true },
  ],

  step: async ({ page }, use, testInfo) => {
    let count = 0;
    const run: StepFn = (title, action, options) =>
      test.step(title, async () => {
        const result = await action?.();
        count += 1;
        const shot = await page.screenshot({ animations: "disabled", fullPage: options?.full ?? false });
        await testInfo.attach(`${String(count).padStart(2, "0")} · ${title}`, { body: shot, contentType: "image/png" });
        return result as never;
      });
    await use(run);
  },
});

export { expect };

/** Chờ trang tải xong phần hiển thị (mạng yên và phông chữ sẵn sàng) trước khi chụp. */
export async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.evaluate(() => document.fonts.ready);
}
