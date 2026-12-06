import { benefitsOf, profileOf, SAMPLE_PASSWORD, USERS, type Role, type SubscriptionFixture, type TestUser } from "./fixtures";
import { fail, ok, type MockApi } from "./mockApi";
import { fakeAccessToken } from "./session";

/** Email đặt sẵn để kích hoạt từng kịch bản của backend giả lập. */
export const SCENARIO = {
  locked: "khoa@example.test",
  unverified: "chua-xac-thuc@example.test",
  duplicate: "trung@example.test",
  newCustomer: "moi@example.test",
  googleDisabled: "google-tat@example.test",
  googleStaff: "google-nhan-vien@example.test",
  otp: "123456",
} as const;

export interface BackendState {
  /** Người dùng đang đăng nhập theo góc nhìn của backend giả lập. */
  current: TestUser | null;
  verified: Set<string>;
}

const tokensFor = (user: TestUser) =>
  ok({ accessToken: fakeAccessToken(user), refreshToken: "e2e-refresh-token", expiresIn: 900, tokenType: "Bearer" });

const byEmail = (email: string) => Object.values(USERS).find((user) => user.email === email);

/** Các endpoint xác thực: đăng nhập, đăng ký, OTP, quên mật khẩu, Google, hồ sơ. */
export function mockAuthBackend(api: MockApi): BackendState {
  const state: BackendState = { current: null, verified: new Set() };

  api
    .on("POST /api/auth/login", (request) => {
      const { email, password } = request.postDataJSON() as { email: string; password: string };
      if (email === SCENARIO.locked) return fail(423, "ACCOUNT_LOCKED", "Account is locked for 15 minutes.");
      if (email === SCENARIO.unverified && !state.verified.has(email)) {
        return fail(403, "ACCOUNT_NOT_VERIFIED", "Account email is not verified. Please verify your email.");
      }
      const user = email === SCENARIO.unverified || email === SCENARIO.newCustomer ? { ...USERS.CUSTOMER, email } : byEmail(email);
      if (!user || password !== SAMPLE_PASSWORD) return fail(401, "INVALID_CREDENTIALS", "Invalid email or password");
      state.current = user;
      return tokensFor(user);
    })
    .on("POST /api/auth/google", (request) => {
      const { idToken } = request.postDataJSON() as { idToken: string };
      if (idToken === "google-disabled") return fail(403, "GOOGLE_LOGIN_DISABLED", "Google sign-in is turned off for this account.");
      if (idToken === "google-staff") return fail(401, "INVALID_CREDENTIALS", "Google login is not supported for staff accounts.");
      state.current = USERS.CUSTOMER;
      return tokensFor(USERS.CUSTOMER);
    })
    .on("POST /api/auth/register", (request) => {
      const { email } = request.postDataJSON() as { email: string };
      if (email === SCENARIO.duplicate) return fail(409, "EMAIL_ALREADY_REGISTERED", "Email is already registered");
      return ok({ accountId: 900, email, status: "PENDING_VERIFICATION" }, 201);
    })
    .on("POST /api/auth/verify-email", (request) => {
      const { email, otp } = request.postDataJSON() as { email: string; otp: string };
      if (otp !== SCENARIO.otp) return fail(400, "INVALID_OTP", "Invalid or expired OTP.");
      state.verified.add(email);
      return ok(null);
    })
    .on("POST /api/auth/resend-verification", ok(null))
    .on("POST /api/auth/forgot-password", ok({ message: "If the email is registered, a password reset code has been sent." }))
    .on("POST /api/auth/reset-password", (request) => {
      const { otp } = request.postDataJSON() as { otp: string };
      return otp === SCENARIO.otp ? ok({ message: "Password has been reset successfully." }) : fail(400, "INVALID_OTP", "Invalid or expired OTP.");
    })
    .on("POST /api/auth/refresh", () => (state.current ? tokensFor(state.current) : fail(401, "UNAUTHORIZED", "Authentication is required.")))
    .on("POST /api/auth/logout", () => {
      state.current = null;
      return ok(null);
    })
    .on("GET /api/users/me", () =>
      state.current ? ok(profileOf(state.current)) : fail(401, "UNAUTHORIZED", "Authentication is required."),
    );

  return state;
}

/** Dữ liệu nền mà mọi trang khách đã đăng nhập đều tải (header, giỏ hàng, gói hội viên). */
export function mockCustomerBasics(api: MockApi, options: { subscriptions?: SubscriptionFixture[]; passwordSet?: boolean; googleLinked?: boolean } = {}): void {
  const active = options.subscriptions ?? [];
  api
    .on("GET /api/cart", ok({ items: [], stockAdjustments: [] }))
    .on("GET /api/customer/subscriptions/active/all", ok(active))
    .on("GET /api/customer/subscriptions/active", ok(active[0] ?? null))
    .on("GET /api/customer/subscriptions/benefits", ok(benefitsOf(active)))
    .on("GET /api/users/me/sign-in-methods", ok({ hasPassword: options.passwordSet ?? true, googleLinked: options.googleLinked ?? false }));
}

export const roleEmail = (role: Role) => USERS[role].email;

/** Số liệu hệ thống cho trang tổng quan Admin (GET /api/management/admin/system/metrics). */
export function mockAdminMetrics(api: MockApi): void {
  const now = new Date().toISOString();
  api.on(
    "GET /api/management/admin/system/metrics",
    ok({
      generatedAt: now,
      window: { from: new Date(Date.now() - 15 * 60_000).toISOString(), to: now },
      instance: { instanceId: "e2e-1", startedAt: now, uptimeSeconds: 86_400 },
      overview: {
        totalRequests: 1200,
        requestsPerMinute: 80,
        avgLatencyMs: 42,
        p50LatencyMs: 30,
        p95LatencyMs: 120,
        p99LatencyMs: 240,
        maxLatencyMs: 900,
        clientErrorCount: 12,
        serverErrorCount: 1,
        errorRate: 0.001,
      },
      components: {
        db: { status: "UP", activeConnections: 2, idleConnections: 8, pendingConnections: 0 },
        redis: { status: "UP" },
        jvm: { heapUsedMb: 256, heapMaxMb: 1024, threadsLive: 42, cpuUsage: 0.12 },
      },
    }),
  );
}
