import type { Page } from "@playwright/test";
import { mockAuthBackend, mockCustomerBasics, SCENARIO } from "../support/backend";
import { SAMPLE_PASSWORD, USERS } from "../support/fixtures";
import { stubGoogle } from "../support/googleStub";
import { SESSION_STORAGE_KEYS, readStorage } from "../support/session";
import { expect, settle, test } from "../support/test";

const returnToAbout = "?returnUrl=%2Fabout";

async function fillLogin(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
}

// Bỏ qua vùng thông báo chuyển trang của Next (cũng có role="alert").
const alertOf = (page: Page) => page.locator('[role="alert"]:not(#__next-route-announcer__)');

const submitLogin = (page: Page) => page.getByRole("button", { name: /^Đăng nhập$/ }).click();

const sign = (page: Page) => page.locator("canvas").first().evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

test.describe("B. Đăng nhập và đăng ký", () => {
  test.beforeEach(({ api }) => {
    mockCustomerBasics(api);
  });

  test("B1 · Đăng nhập: kiểm tra lỗi từng ô", async ({ page, step }) => {
    await step("Mở trang đăng nhập", async () => {
      await page.goto("/login");
      await settle(page);
      await expect(page.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();
    });

    await step("Gửi form trống hiện lỗi email và mật khẩu", async () => {
      await submitLogin(page);
      await expect(page.getByText("Vui lòng nhập địa chỉ email.")).toBeVisible();
      await expect(page.getByText("Vui lòng nhập mật khẩu.")).toBeVisible();
    });

    await step("Email sai định dạng", async () => {
      await fillLogin(page, "sai-email", "abc");
      await submitLogin(page);
      await expect(page.getByText("Email không đúng định dạng.")).toBeVisible();
    });

    await step("Sửa email thì lỗi của ô đó biến mất", async () => {
      await page.getByLabel("Email").fill("mai@example.test");
      await expect(page.getByText("Email không đúng định dạng.")).toHaveCount(0);
    });
  });

  test("B2 · Bảng LED đổi chữ theo thao tác của khách", async ({ page, step }) => {
    let idle = "";
    await step("Chưa gõ gì: bảng LED chào mừng", async () => {
      await page.goto("/login");
      await settle(page);
      idle = await sign(page);
      expect(idle.length).toBeGreaterThan(1000);
    });

    await step("Gõ email: bảng LED chào theo tên", async () => {
      await page.getByLabel("Email").fill("mai@example.test");
      await expect.poll(() => sign(page)).not.toBe(idle);
    });

    await step("Vào ô mật khẩu: bảng LED báo bảo mật", async () => {
      const withEmail = await sign(page);
      await page.getByLabel("Mật khẩu", { exact: true }).focus();
      await expect.poll(() => sign(page)).not.toBe(withEmail);
    });

    await step("Tên rất dài vẫn đọc được, không vỡ bố cục", async () => {
      await page.getByLabel("Email").fill("nguyenthiminhphuongthao2411@example.test");
      await expect(page.locator("canvas").first()).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });

  test("B3 · Sai mật khẩu và tài khoản bị khoá", async ({ page, api, step }) => {
    mockAuthBackend(api);
    await step("Sai mật khẩu: thông báo có gợi ý dùng Google", async () => {
      await page.goto("/login");
      await fillLogin(page, USERS.CUSTOMER.email, "SaiMatKhau1!");
      await submitLogin(page);
      await expect(alertOf(page)).toContainText("Email hoặc mật khẩu không đúng");
      await expect(alertOf(page)).toContainText("Google");
    });

    await step("Tài khoản bị khoá 15 phút", async () => {
      await fillLogin(page, SCENARIO.locked, SAMPLE_PASSWORD);
      await submitLogin(page);
      await expect(alertOf(page)).toContainText("15 phút");
    });

    await step("Không bị chuyển trang khi đăng nhập lỗi", async () => {
      await expect(page).toHaveURL(/\/login$/);
    });
  });

  test("B4 · Tài khoản chưa xác thực: nhập OTP rồi vào luôn", async ({ page, api, step }) => {
    mockAuthBackend(api);
    await step("Đăng nhập tài khoản chưa xác thực mở bước OTP", async () => {
      await page.goto(`/login${returnToAbout}`);
      await fillLogin(page, SCENARIO.unverified, SAMPLE_PASSWORD);
      await submitLogin(page);
      await expect(page.getByRole("heading", { name: "Xác thực email" })).toBeVisible();
    });

    await step("OTP sai báo lỗi", async () => {
      await page.getByLabel(/Mã OTP gửi tới/).fill("000000");
      await page.getByRole("button", { name: "Xác thực email" }).click();
      await expect(alertOf(page)).toContainText("Mã OTP không đúng hoặc đã hết hạn");
    });

    await step("OTP đúng thì tự đăng nhập và quay lại trang đang xem", async () => {
      await page.getByLabel(/Mã OTP gửi tới/).fill(SCENARIO.otp);
      await page.getByRole("button", { name: "Xác thực email" }).click();
      await expect(page).toHaveURL(/\/about$/);
      await expect(page.getByRole("button", { name: "Trình đơn người dùng" })).toBeVisible();
    });
  });

  test("B5 · Đăng nhập thành công: khách về trang cũ, nhân viên về khu làm việc", async ({ page, api, step }) => {
    mockAuthBackend(api);
    api.allowEmptyLists();
    await step("Khách đăng nhập quay lại đúng returnUrl", async () => {
      await page.goto(`/login${returnToAbout}`);
      await fillLogin(page, USERS.CUSTOMER.email, SAMPLE_PASSWORD);
      await submitLogin(page);
      await expect(page).toHaveURL(/\/about$/);
      await expect(page.getByRole("button", { name: "Trình đơn người dùng" })).toBeVisible();
    });

    await step("Đăng xuất rồi đăng nhập bằng nhân viên: vào khu làm việc, bỏ qua returnUrl", async () => {
      await page.evaluate(() => {
        localStorage.clear();
        document.cookie = "access_token=; path=/; max-age=0";
      });
      await page.goto(`/login${returnToAbout}`);
      await fillLogin(page, USERS.STAFF.email, SAMPLE_PASSWORD);
      await submitLogin(page);
      await expect(page).toHaveURL(/\/staff$/);
    });
  });

  test("B6 · Ghi nhớ đăng nhập: bỏ tick thì phiên bị đánh dấu không giữ", async ({ page, api, step }) => {
    mockAuthBackend(api);
    await step("Mặc định đã tick ghi nhớ", async () => {
      await page.goto(`/login${returnToAbout}`);
      await expect(page.getByLabel("Ghi nhớ đăng nhập")).toBeChecked();
    });

    await step("Bỏ tick và đăng nhập", async () => {
      await page.getByLabel("Ghi nhớ đăng nhập").uncheck();
      await fillLogin(page, USERS.CUSTOMER.email, SAMPLE_PASSWORD);
      await submitLogin(page);
      await expect(page).toHaveURL(/\/about$/);
    });

    await step("Phiên được đánh dấu không giữ sau khi đóng trình duyệt", async () => {
      expect(await readStorage(page, SESSION_STORAGE_KEYS.forget)).toBe("1");
      const cookies = await page.context().cookies();
      const alive = cookies.find((cookie) => cookie.name === "session_alive");
      expect(alive, "cookie phiên không có hạn").toBeDefined();
      expect(alive!.expires).toBe(-1);
    });
  });

  test("B7 · Đăng ký: điều kiện mật khẩu, email trùng, OTP rồi vào luôn", async ({ page, api, step }) => {
    mockAuthBackend(api);
    const email = page.getByLabel("Email");
    const password = page.getByLabel("Mật khẩu", { exact: true });
    const confirm = page.getByLabel("Xác nhận mật khẩu");
    const rule = (name: string) => page.getByRole("list", { name: "Điều kiện mật khẩu" }).getByRole("listitem").filter({ hasText: name });

    await step("Mở trang đăng ký", async () => {
      await page.goto(`/register${returnToAbout}`);
      await settle(page);
      await expect(page.getByRole("heading", { name: "Tạo tài khoản" })).toBeVisible();
    });

    await step("Mật khẩu yếu: các điều kiện chưa đạt", async () => {
      await password.fill("abc");
      await expect(rule("Có chữ hoa")).toContainText("chưa đạt");
      await expect(rule("8–72 ký tự")).toContainText("chưa đạt");
    });

    await step("Dấu cách và chữ có dấu bị báo không hợp lệ", async () => {
      await password.fill("Abc 1234!");
      await expect(rule("Không dấu, không cách")).toContainText("chưa đạt");
      await password.fill("Mật1234!A");
      await expect(rule("Không dấu, không cách")).toContainText("chưa đạt");
    });

    await step("Mật khẩu đạt đủ điều kiện", async () => {
      await password.fill(SAMPLE_PASSWORD);
      for (const name of ["8–72 ký tự", "Có chữ hoa", "Có chữ thường", "Có chữ số", "Ký tự @$!%*?&", "Không dấu, không cách"]) {
        await expect(rule(name)).toContainText("(đạt)");
      }
    });

    await step("Hai mật khẩu không trùng nhau", async () => {
      await confirm.fill("Password123?");
      await expect(page.getByText("Hai mật khẩu chưa trùng khớp.")).toBeVisible();
    });

    await step("Email đã đăng ký bị từ chối kèm gợi ý", async () => {
      await email.fill(SCENARIO.duplicate);
      await confirm.fill(SAMPLE_PASSWORD);
      await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
      await expect(alertOf(page)).toContainText("đã được đăng ký");
      await expect(alertOf(page)).toContainText("Quên mật khẩu");
    });

    await step("Email mới: sang bước nhập OTP", async () => {
      await email.fill(SCENARIO.newCustomer);
      await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Xác thực email" })).toBeVisible();
    });

    await step("OTP đúng: tự đăng nhập và chuyển trang", async () => {
      await page.getByLabel(/Mã OTP gửi tới/).fill(SCENARIO.otp);
      await page.getByRole("button", { name: "Xác thực email" }).click();
      await expect(page).toHaveURL(/\/about$/);
    });
  });

  test("B8 · Quên mật khẩu: OTP và quy tắc mật khẩu mới", async ({ page, api, step }) => {
    mockAuthBackend(api);
    const dialog = page.getByRole("dialog");

    await step("Mở hộp Quên mật khẩu", async () => {
      await page.goto("/login");
      await page.getByRole("button", { name: "Quên mật khẩu?" }).click();
      await expect(page.getByLabel("Địa chỉ email tài khoản")).toBeVisible();
    });

    await step("Gửi mã OTP tới email", async () => {
      await page.getByLabel("Địa chỉ email tài khoản").fill(USERS.CUSTOMER.email);
      await page.getByRole("button", { name: /Gửi mã OTP qua Email/ }).click();
      await expect(page.getByPlaceholder("Nhập mật khẩu mới")).toBeVisible();
    });

    await step("Mật khẩu mới quá yếu bị chặn trước khi gọi máy chủ", async () => {
      await page.getByPlaceholder("Nhập mật khẩu mới").fill("12345678");
      await page.getByLabel("Nhập lại mật khẩu mới").fill("12345678");
      await page.getByLabel("Mã OTP từ Email").fill(SCENARIO.otp);
      await page.getByRole("button", { name: /Thay đổi mật khẩu/ }).click();
      await expect(page.getByText(/Mật khẩu mới phải có 8–72 ký tự/)).toBeVisible();
      expect(api.called("POST", "/api/auth/reset-password")).toBe(false);
    });

    await step("Mật khẩu hợp lệ: đặt lại thành công", async () => {
      await page.getByPlaceholder("Nhập mật khẩu mới").fill(SAMPLE_PASSWORD);
      await page.getByLabel("Nhập lại mật khẩu mới").fill(SAMPLE_PASSWORD);
      await page.getByRole("button", { name: /Thay đổi mật khẩu/ }).click();
      await expect(page.getByText("Đặt lại mật khẩu thành công", { exact: false }).first()).toBeVisible();
      await expect(dialog).toHaveCount(0, { timeout: 15_000 });
    });
  });

  test("B9 · Đăng nhập bằng Google (nút giả lập)", async ({ page, api, step }) => {
    mockAuthBackend(api);
    await stubGoogle(page);

    await step("Trang đăng nhập có nút Google", async () => {
      await page.goto(`/login${returnToAbout}`);
      await expect(page.getByRole("button", { name: /Tiếp tục với Google/ })).toBeVisible();
    });

    await step("Tài khoản đã huỷ liên kết thấy thông báo rõ ràng", async () => {
      await page.unroute("https://accounts.google.com/gsi/client");
      await stubGoogle(page, "google-disabled");
      await page.reload();
      await page.getByRole("button", { name: /Tiếp tục với Google/ }).click();
      await expect(alertOf(page)).toContainText("đã tắt đăng nhập Google");
    });

    await step("Tài khoản nhân viên bị từ chối", async () => {
      await page.unroute("https://accounts.google.com/gsi/client");
      await stubGoogle(page, "google-staff");
      await page.reload();
      await page.getByRole("button", { name: /Tiếp tục với Google/ }).click();
      await expect(alertOf(page)).toContainText("Tài khoản nhân viên");
    });

    await step("Google hợp lệ: đăng nhập và quay lại trang cũ", async () => {
      await page.unroute("https://accounts.google.com/gsi/client");
      await stubGoogle(page);
      await page.reload();
      await page.getByRole("button", { name: /Tiếp tục với Google/ }).click();
      await expect(page).toHaveURL(/\/about$/);
      await expect(page.getByRole("button", { name: "Trình đơn người dùng" })).toBeVisible();
    });
  });
});
