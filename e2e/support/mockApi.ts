import type { Page, Request, Route } from "@playwright/test";

export const API_ORIGIN = process.env.E2E_API ?? "https://dev-api.lumintra.shop";

export interface MockResponse {
  status?: number;
  body?: unknown;
}

export type Handler = MockResponse | ((request: Request, params: Record<string, string>) => MockResponse | Promise<MockResponse>);

/** Phản hồi thành công theo hợp đồng `{ data: ... }`. */
export const ok = (data: unknown, status = 200): MockResponse => ({ status, body: { data } });

/** Phản hồi lỗi theo hợp đồng của backend. */
export const fail = (status: number, code: string, message: string): MockResponse => ({
  status,
  body: { code, message, status, timestamp: new Date().toISOString(), traceId: "e2e-trace", details: [] },
});

interface Rule {
  method: string;
  matcher: RegExp;
  names: string[];
  handler: Handler;
}

function compile(pattern: string): { matcher: RegExp; names: string[] } {
  const names: string[] = [];
  const source = pattern
    .split("/")
    .map((part) => {
      if (part.startsWith(":")) {
        names.push(part.slice(1));
        return "([^/]+)";
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");
  return { matcher: new RegExp(`^${source}$`), names };
}

const CORS = (origin: string) => ({
  "access-control-allow-origin": origin,
  "access-control-allow-credentials": "true",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  vary: "origin",
});

/**
 * API giả lập ở ranh giới mạng. Request tới API dev chưa khai báo thì trả 501 và bị ghi lại để test báo lỗi, trừ khi
 * bật `publicStore` (cho đi thẳng tới server thật, chỉ các lệnh GET của cửa hàng) hoặc `emptyLists`.
 */
export class MockApi {
  private rules: Rule[] = [];
  readonly unmocked: string[] = [];
  readonly calls: Array<{ method: string; path: string; body: unknown }> = [];

  constructor(
    private readonly page: Page,
    private readonly options: { publicStore?: boolean; emptyLists?: boolean } = {},
  ) {}

  /** Khai báo phản hồi cho `METHOD /api/duong-dan/:tham-so`. Khai báo sau ghi đè khai báo trước. */
  on(route: string, handler: Handler): this {
    const [method, path] = route.split(" ");
    const { matcher, names } = compile(path);
    this.rules.unshift({ method, matcher, names, handler });
    return this;
  }

  /** Cho các lệnh GET chưa khai báo trả danh sách trống, dùng cho khu nội bộ nơi chỉ kiểm tra khung và quyền. */
  allowEmptyLists(): this {
    this.options.emptyLists = true;
    return this;
  }

  async install(): Promise<void> {
    await this.page.route(`${API_ORIGIN}/**`, (route) => this.handle(route));
  }

  private async handle(route: Route): Promise<void> {
    const request = route.request();
    const origin = (await request.headerValue("origin")) ?? "http://localhost:3100";
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: CORS(origin) });
      return;
    }

    const url = new URL(request.url());
    const rule = this.rules.find((candidate) => candidate.method === request.method() && candidate.matcher.test(url.pathname));
    let body: unknown;
    try {
      body = request.postDataJSON();
    } catch {
      body = request.postData();
    }
    this.calls.push({ method: request.method(), path: url.pathname, body });

    if (rule) {
      const params = Object.fromEntries(rule.names.map((name, index) => [name, url.pathname.match(rule.matcher)![index + 1]]));
      const result = typeof rule.handler === "function" ? await rule.handler(request, params) : rule.handler;
      await route.fulfill({
        status: result.status ?? 200,
        headers: { ...CORS(origin), "content-type": "application/json" },
        body: JSON.stringify(result.body ?? {}),
      });
      return;
    }

    if (this.options.publicStore && request.method() === "GET" && url.pathname.startsWith("/api/store/")) {
      // Token giả không hợp lệ với server thật: bỏ Authorization để cửa hàng công khai không trả 401 (app sẽ coi là phiên hết hạn).
      const { authorization: _token, ...headers } = request.headers();
      await route.continue({ headers });
      return;
    }
    if (this.options.emptyLists && request.method() === "GET") {
      await route.fulfill({ status: 200, headers: { ...CORS(origin), "content-type": "application/json" }, body: JSON.stringify({ data: [] }) });
      return;
    }

    this.unmocked.push(`${request.method()} ${url.pathname}`);
    await route.fulfill({
      status: 501,
      headers: { ...CORS(origin), "content-type": "application/json" },
      body: JSON.stringify({ code: "E2E_NOT_MOCKED", message: `Chưa giả lập ${request.method()} ${url.pathname}`, status: 501, details: [] }),
    });
  }

  called(method: string, path: string): boolean {
    return this.calls.some((call) => call.method === method && call.path === path);
  }

  lastBody(method: string, path: string): unknown {
    return [...this.calls].reverse().find((call) => call.method === method && call.path === path)?.body;
  }
}
