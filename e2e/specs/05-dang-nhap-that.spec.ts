import { expect, settle, test } from "../support/test";

// Đăng nhập thật tới API dev. Chỉ chạy khi có E2E_EMAIL và E2E_PASSWORD trong môi trường;
// thông tin này không được ghi vào file, log hay báo cáo (không đưa vào tên bước, không in ra).
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.use({ apiMode: "real" });

test.describe("E. Đăng nhập thật (tuỳ chọn)", () => {
  test.skip(!email || !password, "Đặt E2E_EMAIL và E2E_PASSWORD để chạy luồng đăng nhập thật.");

  test("E1 · Đăng nhập bằng tài khoản thật của khách", async ({ page, step }) => {
    await step("Mở trang đăng nhập", async () => {
      await page.goto("/login?returnUrl=%2Fabout");
      await settle(page);
    });

    await step("Điền email và mật khẩu rồi đăng nhập", async () => {
      await page.getByLabel("Email").fill(email!);
      await page.getByLabel("Mật khẩu", { exact: true }).fill(password!);
      // Bước này chụp sau khi đã chuyển trang nên ảnh không chứa email hay mật khẩu vừa nhập.
      await page.getByRole("button", { name: /^Đăng nhập$/ }).click();
      await expect(page).toHaveURL(/\/(about|staff|manager|designer|admin)$/, { timeout: 20_000 });
    });

    await step("Đã đăng nhập: có menu người dùng", async () => {
      await settle(page);
      await expect(page.getByRole("button", { name: "Trình đơn người dùng" })).toBeVisible();
    });
  });
});
