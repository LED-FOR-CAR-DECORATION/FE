// Lỗi nhập liệu, phiên "ghi nhớ đăng nhập", điều hướng sau đăng nhập và chữ trên bảng LED.
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { closeBrowser, resetBrowser } from "../support/browser.mjs";

const { loginErrors, registerErrors, isValidRegistration } = await import("@/features/auth/validation");
const { isStrongPassword } = await import("@/features/auth/passwordRules");
const { safeRedirect, destinationAfterSignIn, withReturnUrl } = await import("@/features/auth/redirect");
const { ledMessage, ellipsize } = await import("@/features/auth/ledMessage");
const session = await import("@/lib/auth/session");
const { resolveGoogleClientId } = await import("@/features/auth/googleClient");

describe("lỗi nhập liệu", () => {
  it("đăng nhập", () => {
    assert.deepEqual(Object.keys(loginErrors("", "")), ["email", "password"]);
    assert.match(loginErrors("sai-email", "x").email, /định dạng/);
    assert.deepEqual(loginErrors(" a@b.vn ", "x"), {});
  });

  it("đăng ký", () => {
    const valid = { email: "a@b.vn", password: "Abc1234!", confirmPassword: "Abc1234!" };
    assert.ok(isValidRegistration(valid));
    assert.ok(!isValidRegistration({ ...valid, confirmPassword: "Abc1234?" }));
    assert.ok(!isValidRegistration({ ...valid, email: "a@b" }));
    assert.ok(registerErrors({ ...valid, password: "abc", confirmPassword: "abc" }, true).password);
    // Chưa bấm Đăng ký: không báo ô trống.
    assert.deepEqual(Object.values(registerErrors({ email: "", password: "", confirmPassword: "" }, false)), [undefined, undefined, undefined]);
  });

  it("điều kiện mật khẩu", () => {
    assert.ok(isStrongPassword("Abc1234!"));
    assert.ok(isStrongPassword("Aa1!" + "x".repeat(68)));
    for (const weak of ["abc1234!", "ABC1234!", "Abcdefg!", "Abc12345", "Ab1!", "Aa1!" + "x".repeat(69), "Abc 1234!", "Abc1234!#", "Mật1234!A"]) assert.ok(!isStrongPassword(weak), weak);
  });
});

describe("phiên ghi nhớ đăng nhập", () => {
  const user = { userId: "1", email: "a@b.vn", fullName: "A", role: "CUSTOMER" };
  const signIn = (remember) => {
    session.saveTokens("access", "refresh", 900);
    session.setRememberSession(remember);
    session.saveSession(user);
  };
  beforeEach(resetBrowser);

  it("có ghi nhớ thì còn sau khi đóng trình duyệt", () => {
    signIn(true);
    closeBrowser();
    assert.equal(session.loadSession()?.userId, "1");
    assert.equal(session.getRefreshToken(), "refresh");
  });

  it("không ghi nhớ thì còn trong lần mở này, kể cả sau khi làm mới token", () => {
    signIn(false);
    session.saveTokens("access2", "refresh2", 900);
    assert.equal(session.getRefreshToken(), "refresh2");
    assert.equal(session.loadSession()?.userId, "1");
  });

  it("không ghi nhớ thì mất sau khi đóng trình duyệt", () => {
    signIn(false);
    closeBrowser();
    assert.equal(session.readAccessToken(), "");
    assert.equal(session.getRefreshToken(), null);
    assert.equal(session.loadSession(), null);
  });
});

describe("điều hướng sau đăng nhập", () => {
  const origin = "https://www.lumintra.shop";

  it("chặn returnUrl ra ngoài web", () => {
    for (const bad of [null, "", "https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "javascript:alert(1)", "/..//evil.com"]) {
      assert.equal(safeRedirect(bad, origin), "/", JSON.stringify(bad));
    }
    assert.equal(safeRedirect("/products/5?x=1#y", origin), "/products/5?x=1#y");
  });

  it("chỉ quay lại trang vai trò được vào", () => {
    assert.equal(destinationAfterSignIn("CUSTOMER", "/products/5"), "/products/5");
    assert.equal(destinationAfterSignIn("CUSTOMER", "/admin/users"), "/");
    assert.equal(destinationAfterSignIn("MANAGER", "/"), "/manager");
  });

  it("giữ returnUrl khi chuyển trang", () => {
    assert.equal(withReturnUrl("/register", "/cart?a=1"), "/register?returnUrl=%2Fcart%3Fa%3D1");
    assert.equal(withReturnUrl("/register", "/"), "/register");
  });
});

describe("Google Client ID", () => {
  it("biến trống thì dùng ID mặc định, có giá trị thì ghi đè", () => {
    for (const empty of [undefined, "", "  "]) assert.match(resolveGoogleClientId(empty), /\.apps\.googleusercontent\.com$/);
    assert.equal(resolveGoogleClientId(" other-id "), "other-id");
  });
});

describe("chữ trên bảng LED", () => {
  const base = { mode: "login", email: "", typingSecret: false, step: "form" };

  it("theo việc khách đang làm", () => {
    assert.equal(ledMessage(base), "XIN CHÀO");
    assert.equal(ledMessage({ ...base, mode: "register" }), "THÀNH VIÊN MỚI");
    assert.equal(ledMessage({ ...base, email: "minh.anh.tran.2411@gmail.com" }), "CHÀO MINH.ANH.TRAN.2411");
    assert.equal(ledMessage({ ...base, email: "a@b.vn", typingSecret: true }), "● BẢO MẬT ●");
    assert.equal(ledMessage({ ...base, step: "otp" }), "KIỂM TRA EMAIL");
    assert.equal(ledMessage({ ...base, step: "done" }), "VÀO THÔI!");
  });

  it("cắt chữ dài bằng dấu … khi không được chạy chữ", () => {
    const fits = (text) => Array.from(text).length <= 8;
    assert.equal(ellipsize("XIN CHÀO", fits), "XIN CHÀO");
    assert.equal(ellipsize("CHÀO NGUYỄN", fits), "CHÀO NG…");
    // Không để khoảng trắng trước dấu ….
    assert.equal(ellipsize("CHÀO AB CDEF", (text) => Array.from(text).length <= 6), "CHÀO…");
    assert.equal(ellipsize("ABC", () => false), "…");
  });
});
