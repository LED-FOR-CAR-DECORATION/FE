// Đăng nhập qua `authService` thật; chỉ tầng truyền tải (axios) được giả lập.
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import axios, { AxiosError } from "axios";
import { resetBrowser } from "../support/browser.mjs";

process.env.NEXT_PUBLIC_API_URL = "https://api.test";
const { authService } = await import("@/features/auth/services/auth.service");
const { AuthError } = await import("@/features/auth/authErrors");
const session = await import("@/lib/auth/session");
const account = await import("@/lib/api/account");

const jwt = (payload) => `x.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.y`;
const accessToken = jwt({ sub: "7", email: "mai@example.test", roles: ["ROLE_CUSTOMER"], exp: 4102444800 });

let requests = [];
function backend(status, body) {
  axios.defaults.adapter = async (config) => {
    requests.push({ url: config.url, data: config.data });
    const response = { status, statusText: String(status), data: body, headers: { "content-type": "application/json" }, config, request: {} };
    if (status < 400) return response;
    throw new AxiosError("Request failed", AxiosError.ERR_BAD_RESPONSE, config, {}, response);
  };
}
const failure = (status, code, message) => backend(status, { code, message, status, details: [] });

async function rejected(promise) {
  try {
    await promise;
  } catch (error) {
    assert.ok(error instanceof AuthError);
    assert.ok(error.cause, "giữ lỗi gốc");
    return error;
  }
  assert.fail("phải ném lỗi");
}

beforeEach(() => {
  resetBrowser();
  requests = [];
});

describe("thành công", () => {
  const ok = { data: { accessToken, refreshToken: "refresh", expiresIn: 900 } };

  it("đăng nhập email lưu token và dựng người dùng từ token", async () => {
    backend(200, ok);
    const user = await authService.login(" Mai@Example.test ", "secret");
    assert.deepEqual([user.userId, user.email, user.role], ["7", "mai@example.test", "CUSTOMER"]);
    assert.equal(session.getRefreshToken(), "refresh");
    assert.match(requests[0].url, /\/api\/auth\/login$/);
    assert.match(requests[0].data, /mai@example\.test/);
  });

  it("đăng nhập Google gửi ID token", async () => {
    backend(200, ok);
    const user = await authService.loginWithGoogle("id-token");
    assert.equal(user.role, "CUSTOMER");
    assert.match(requests[0].url, /\/api\/auth\/google$/);
    assert.deepEqual(JSON.parse(requests[0].data), { idToken: "id-token" });
  });
});

describe("lỗi nghiệp vụ", () => {
  const cases = [
    [401, "INVALID_CREDENTIALS", "Invalid email or password", /không đúng\. Nếu bạn đăng ký bằng Google/],
    [401, "INVALID_CREDENTIALS", "Google login is not supported for staff accounts.", /nhân viên/],
    [401, "INVALID_CREDENTIALS", "Account is suspended or deleted.", /bị khoá/],
    [401, "INVALID_CREDENTIALS", "Failed to verify Google token.", /Google/],
    [423, "ACCOUNT_LOCKED", "Account is locked for 15 minutes.", /15 phút/],
    [403, "ACCOUNT_NOT_VERIFIED", "Account email is not verified.", /chưa xác thực/],
  ];
  for (const [status, code, serverMessage, expected] of cases) {
    it(`${code}: ${serverMessage}`, async () => {
      failure(status, code, serverMessage);
      const error = await rejected(authService.login("mai@example.test", "secret"));
      assert.equal(error.code, code);
      if (expected instanceof RegExp) assert.match(error.message, expected);
      else assert.equal(error.message, expected);
      assert.equal(session.getRefreshToken(), null);
    });
  }

  it("đăng ký trùng email", async () => {
    failure(409, "EMAIL_ALREADY_REGISTERED", "Email is already registered");
    const error = await rejected(authService.register({ fullName: "", email: "mai@example.test", password: "x", confirmPassword: "x" }));
    assert.match(error.message, /đã được đăng ký.*Quên mật khẩu/);
  });

  it("OTP sai", async () => {
    failure(400, "INVALID_OTP", "Invalid or expired OTP.");
    const error = await rejected(authService.verifyEmail("mai@example.test", "000000"));
    assert.equal(error.message, "Mã OTP không đúng hoặc đã hết hạn.");
  });
});

describe("liên kết Google", () => {
  it("đọc, liên kết và huỷ liên kết", async () => {
    backend(200, { data: { hasPassword: true, googleLinked: true } });
    assert.deepEqual(await account.fetchSignInMethods(), { hasPassword: true, googleLinked: true });
    await account.linkGoogleAccount("id-token");
    await account.unlinkGoogleAccount();
    assert.deepEqual(requests.map((r) => r.url.replace("https://api.test", "")), [
      "/api/users/me/sign-in-methods",
      "/api/users/me/google-link",
      "/api/users/me/google-link",
    ]);
    assert.deepEqual(JSON.parse(requests[1].data), { idToken: "id-token" });
  });

  const cases = [
    [400, "GOOGLE_EMAIL_MISMATCH", /không trùng email/],
    [409, "GOOGLE_ALREADY_LINKED", /tài khoản khác/],
    [409, "PASSWORD_REQUIRED", /đặt mật khẩu/],
    [403, "GOOGLE_LOGIN_DISABLED", /tắt đăng nhập Google/],
  ];
  for (const [status, code, expected] of cases) {
    it(code, async () => {
      failure(status, code, "server message");
      const error = await rejected(account.linkGoogleAccount("id-token"));
      assert.equal(error.code, code);
      assert.match(error.message, expected);
    });
  }
});

describe("lỗi hạ tầng", () => {
  it("mất kết nối tới máy chủ", async () => {
    axios.defaults.adapter = async (config) => {
      throw new AxiosError("Network Error", AxiosError.ERR_NETWORK, config, {});
    };
    const error = await rejected(authService.login("mai@example.test", "secret"));
    assert.match(error.message, /Không kết nối được máy chủ/);
    assert.equal(session.getRefreshToken(), null);
  });

  it("máy chủ lỗi 503", async () => {
    backend(503, undefined);
    const error = await rejected(authService.loginWithGoogle("id-token"));
    assert.ok(error.message.length > 0);
    assert.equal(error.code, undefined);
  });

  it("phản hồi thiếu access token", async () => {
    backend(200, { data: {} });
    await rejected(authService.login("mai@example.test", "secret"));
    assert.equal(session.getRefreshToken(), null);
  });
});
