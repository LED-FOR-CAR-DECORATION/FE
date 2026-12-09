import type { Page } from "@playwright/test";
import { mockAuthBackend, mockCustomerBasics } from "../support/backend";
import { USERS, profileOf, subscription } from "../support/fixtures";
import { stubGoogle } from "../support/googleStub";
import { fail, ok, type MockApi } from "../support/mockApi";
import { signInAs } from "../support/session";
import { expect, settle, test } from "../support/test";

type BasicsOptions = Parameters<typeof mockCustomerBasics>[1];

/** Khách đã đăng nhập sẵn; mọi lệnh GET chưa khai báo trả danh sách trống. */
async function enterAsCustomer(page: Page, api: MockApi, options: BasicsOptions = {}) {
  const backend = mockAuthBackend(api);
  backend.current = USERS.CUSTOMER;
  mockCustomerBasics(api, options);
  api.allowEmptyLists();
  await signInAs(page, USERS.CUSTOMER);
  return backend;
}

const alertOf = (page: Page) => page.locator('[role="alert"]:not(#__next-route-announcer__)');

test.describe("C. Khách đã đăng nhập", () => {
  test("C1 · Hồ sơ: sửa họ tên và số điện thoại", async ({ page, api, step }) => {
    await enterAsCustomer(page, api);
    api.on("PUT /api/users/me", (request) => {
      const body = request.postDataJSON() as { name: string; phone: string | null };
      return ok({ ...profileOf(USERS.CUSTOMER), name: body.name, phone: body.phone });
    });

    await step("Mở trang hồ sơ", async () => {
      await page.goto("/profile");
      await expect(page.getByRole("heading", { name: "Thông tin cá nhân" })).toBeVisible();
      await expect(page.getByLabel("Họ tên hiển thị")).toHaveValue(USERS.CUSTOMER.name);
      await settle(page);
    });

    await step("Các ô bị khoá cho tới khi bấm Chỉnh sửa", async () => {
      await expect(page.getByLabel("Họ tên hiển thị")).toBeDisabled();
      await page.getByRole("button", { name: "Chỉnh sửa" }).click();
      await expect(page.getByLabel("Họ tên hiển thị")).toBeEnabled();
    });

    await step("Họ tên trống và số điện thoại sai bị chặn", async () => {
      await page.getByLabel("Họ tên hiển thị").fill("");
      await page.getByRole("button", { name: "Lưu thay đổi" }).click();
      await expect(alertOf(page)).toContainText("không được để trống");
      await page.getByLabel("Họ tên hiển thị").fill("Mai Khách Hàng");
      await page.getByLabel("Số điện thoại").fill("abc");
      await page.getByRole("button", { name: "Lưu thay đổi" }).click();
      await expect(alertOf(page)).toContainText("8–15 chữ số");
      expect(api.called("PUT", "/api/users/me")).toBe(false);
    });

    await step("Lưu thành công", async () => {
      await page.getByLabel("Số điện thoại").fill("0912 345 678");
      await page.getByRole("button", { name: "Lưu thay đổi" }).click();
      await expect(page.getByText("Đã cập nhật thông tin cá nhân.")).toBeVisible();
      expect(api.lastBody("PUT", "/api/users/me")).toMatchObject({ name: "Mai Khách Hàng", phone: "0912345678" });
      await expect(page.getByLabel("Họ tên hiển thị")).toHaveValue("Mai Khách Hàng");
    });
  });

  test("C1b · Thẻ bảo mật: chỉ mật khẩu, thêm liên kết Google", async ({ page, api, step }) => {
    await enterAsCustomer(page, api, { googleLinked: false });
    await stubGoogle(page);
    api.on("PUT /api/users/me/google-link", ok({ hasPassword: true, googleLinked: true }));

    await step("Chưa liên kết: có nút Google và gợi ý đúng Gmail", async () => {
      await page.goto("/profile");
      await expect(page.getByRole("heading", { name: "Liên kết Google" })).toBeVisible();
      await expect(page.getByText(`Chọn đúng Gmail ${USERS.CUSTOMER.email} để liên kết.`)).toBeVisible();
      await expect(page.getByRole("button", { name: "Đổi mật khẩu" })).toBeVisible();
      await settle(page);
    });

    await step("Liên kết Google thành công", async () => {
      await page.getByRole("button", { name: /Google/ }).first().click();
      await expect(page.getByText("Đã liên kết Google.")).toBeVisible();
      await expect(page.getByText("Đã liên kết. Bạn đăng nhập được bằng Google hoặc mật khẩu.")).toBeVisible();
      expect(api.called("PUT", "/api/users/me/google-link")).toBe(true);
    });
  });

  test("C1c · Thẻ bảo mật: có Google và mật khẩu, huỷ liên kết có hộp xác nhận", async ({ page, api, step }) => {
    await enterAsCustomer(page, api, { googleLinked: true, passwordSet: true });
    api.on("DELETE /api/users/me/google-link", ok({ hasPassword: true, googleLinked: false }));

    await step("Đã liên kết cả hai", async () => {
      await page.goto("/profile");
      await expect(page.getByText("Đã liên kết. Bạn đăng nhập được bằng Google hoặc mật khẩu.")).toBeVisible();
      await settle(page);
    });

    await step("Bấm Huỷ liên kết mở hộp xác nhận, Giữ liên kết thì không gọi máy chủ", async () => {
      await page.getByRole("button", { name: "Huỷ liên kết" }).click();
      await expect(page.getByRole("dialog")).toContainText("Huỷ liên kết Google?");
      await page.getByRole("button", { name: "Giữ liên kết" }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(api.called("DELETE", "/api/users/me/google-link")).toBe(false);
    });

    await step("Xác nhận huỷ liên kết", async () => {
      await page.getByRole("button", { name: "Huỷ liên kết" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Huỷ liên kết" }).click();
      await expect(page.getByText("Đã huỷ liên kết Google.")).toBeVisible();
      expect(api.called("DELETE", "/api/users/me/google-link")).toBe(true);
    });
  });

  test("C1d · Thẻ bảo mật: chỉ có Google, phải đặt mật khẩu trước khi huỷ", async ({ page, api, step }) => {
    await enterAsCustomer(page, api, { googleLinked: true, passwordSet: false });

    await step("Chưa có mật khẩu: nút Đặt mật khẩu, không cho huỷ liên kết", async () => {
      await page.goto("/profile");
      await expect(page.getByRole("button", { name: "Đặt mật khẩu" })).toBeVisible();
      await expect(page.getByText("Đã liên kết. Đặt mật khẩu trước nếu muốn huỷ.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Huỷ liên kết" })).toBeDisabled();
      await settle(page);
    });

    await step("Mở hộp Đặt mật khẩu", async () => {
      await page.getByRole("button", { name: "Đặt mật khẩu" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
    });
  });

  test("C2 · Gói hội viên của tôi: dải trang trí và công tắc tắt", async ({ page, api, step }) => {
    await enterAsCustomer(page, api, { subscriptions: [subscription({ activatedAt: "2026-01-01T00:00:00Z" })] });

    await step("Trang gói hội viên hiện gói đang dùng", async () => {
      await page.goto("/profile/subscriptions");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText(subscription().planName).first()).toBeVisible();
      await settle(page);
    });

    await step("Có công tắc Hiển thị trang trí hội viên, đang bật", async () => {
      await expect(page.getByLabel("Hiển thị trang trí hội viên")).toBeChecked();
    });

    await step("Tắt trang trí: công tắc được ghi nhớ sau khi tải lại", async () => {
      await page.getByLabel("Hiển thị trang trí hội viên").uncheck();
      await page.reload();
      await expect(page.getByLabel("Hiển thị trang trí hội viên")).not.toBeChecked();
    });
  });

  test("C3 · Màn ăn mừng: hiện một lần cho gói vừa kích hoạt", async ({ page, api, step }) => {
    await enterAsCustomer(page, api, { subscriptions: [subscription({ activatedAt: new Date().toISOString() })] });

    await step("Gói vừa kích hoạt hiện màn ăn mừng", async () => {
      await page.goto("/about");
      await expect(page.getByRole("dialog")).toBeVisible();
      await settle(page);
    });

    await step("Bấm Tuyệt vời để đóng", async () => {
      await page.getByRole("button", { name: "Tuyệt vời" }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    await step("Tải lại trang không hiện lại", async () => {
      await page.reload();
      await settle(page);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  });

  test("C4 · Giỏ hàng trống, đơn mua và thư viện", async ({ page, api, step }) => {
    await enterAsCustomer(page, api);
    api.on("GET /api/cart", ok({ items: [], stockAdjustments: [] }));

    await step("Giỏ hàng trống", async () => {
      await page.goto("/cart");
      await expect(page).toHaveURL(/\/cart$/);
      await settle(page);
    });

    await step("Đơn mua của tôi", async () => {
      await page.goto("/profile/orders");
      await expect(page).toHaveURL(/\/profile\/orders$/);
      await settle(page);
    });

    await step("Thư viện nhân vật", async () => {
      await page.goto("/profile/gallery");
      await expect(page).toHaveURL(/\/profile\/gallery$/);
      await settle(page);
    });
  });

  test("C5 · Phiên hết hạn: khách bị đưa về trang đăng nhập khi máy chủ từ chối", async ({ page, api, step }) => {
    const backend = await enterAsCustomer(page, api);
    backend.current = null;
    api.on("GET /api/users/me", fail(401, "UNAUTHORIZED", "Authentication is required."));

    await step("Mở hồ sơ khi máy chủ không còn nhận phiên", async () => {
      await page.goto("/profile");
      await settle(page);
      await expect(page).not.toHaveURL(/\/profile$/, { timeout: 15_000 });
    });
  });
});
