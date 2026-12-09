import type { BrowserContext, Page } from "@playwright/test";
import { type TestUser } from "./fixtures";

const SESSION_KEY = "led_controller_mock_session";
const REFRESH_KEY = "led_controller_refresh_token";
const ACCESS_COOKIE = "access_token";

const base64url = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** JWT không ký: web chỉ giải mã để lấy vai trò và hạn; server giả lập không kiểm tra chữ ký. */
export function fakeAccessToken(user: TestUser, lifetimeSeconds = 3600): string {
  const payload = {
    sub: String(user.accountId),
    email: user.email,
    name: user.name,
    roles: [`ROLE_${user.role}`],
    exp: Math.floor(Date.now() / 1000) + lifetimeSeconds,
  };
  return `${base64url({ alg: "none" })}.${base64url(payload)}.e2e`;
}

/** Đăng nhập sẵn trước khi trang tải: cookie token, phiên và refresh token như sau một lần đăng nhập thật. */
export async function signInAs(page: Page, user: TestUser): Promise<void> {
  const context: BrowserContext = page.context();
  const origin = process.env.E2E_BASE_URL ?? `http://localhost:${process.env.E2E_PORT ?? 3100}`;
  await context.addCookies([{ name: ACCESS_COOKIE, value: encodeURIComponent(fakeAccessToken(user)), url: origin }]);
  await page.addInitScript(
    ([sessionKey, refreshKey, session]) => {
      localStorage.setItem(sessionKey, session);
      localStorage.setItem(refreshKey, "e2e-refresh-token");
    },
    [SESSION_KEY, REFRESH_KEY, JSON.stringify({ userId: String(user.accountId), email: user.email, fullName: user.name, role: user.role })],
  );
}

export const readStorage = (page: Page, key: string) => page.evaluate((k) => window.localStorage.getItem(k), key);
export const SESSION_STORAGE_KEYS = { session: SESSION_KEY, refresh: REFRESH_KEY, forget: "led_controller_session_forget" };
