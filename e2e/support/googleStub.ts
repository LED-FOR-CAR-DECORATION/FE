import type { Page } from "@playwright/test";

/**
 * Thay script Google Identity Services bằng bản giả: vẽ một nút bấm và gọi `callback` như khi Google trả ID token.
 * Nhờ vậy test chạy được mà không cần tài khoản Google thật.
 */
export async function stubGoogle(page: Page, credential = "e2e-google-id-token"): Promise<void> {
  await page.route("https://accounts.google.com/gsi/client", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        window.google = { accounts: { id: {
          initialize(options) { window.__googleCallback = options.callback; },
          renderButton(parent) {
            parent.innerHTML = '<button type="button" style="width:100%;padding:10px;font:600 14px sans-serif;background:#fff;border:0">Tiếp tục với Google (bản giả lập)</button>';
            parent.firstChild.addEventListener('click', () => window.__googleCallback({ credential: ${JSON.stringify(credential)} }));
          },
        } } };
      `,
    }),
  );
}
