import { mockAdminMetrics, mockAuthBackend, mockCustomerBasics } from "../support/backend";
import { USERS, type Role } from "../support/fixtures";
import { SESSION_STORAGE_KEYS, readStorage, signInAs } from "../support/session";
import { expect, settle, test } from "../support/test";
import type { MockApi } from "../support/mockApi";
import type { Page } from "@playwright/test";

/** Phiên giả lập theo vai trò: backend giả lập nhận ra người dùng này, các lệnh GET khác trả danh sách trống. */
async function enterAs(page: Page, api: MockApi, role: Role) {
  const backend = mockAuthBackend(api);
  backend.current = USERS[role];
  mockCustomerBasics(api);
  mockAdminMetrics(api);
  api.allowEmptyLists();
  await signInAs(page, USERS[role]);
}

const menu = (page: Page) => page.getByRole("navigation", { name: "Menu nội bộ" });

const INTERNAL_AREAS = ["/staff", "/manager", "/designer", "/admin"] as const;

test.describe("D. Phân quyền và khu nội bộ", () => {
  test("D1 · Chưa đăng nhập không vào được khu nội bộ", async ({ page, api, step }) => {
    // Bị chuyển về trang chủ nên trang chủ tải danh sách cửa hàng: trả trống cho gọn.
    api.allowEmptyLists();
    for (const area of INTERNAL_AREAS) {
      await step(`Vào ${area} khi chưa đăng nhập`, async () => {
        await page.goto(area);
        await expect(page).toHaveURL(/\/$/);
      });
    }
  });

  const roleMenus: Array<{ role: Exclude<Role, "CUSTOMER">; home: string; has: string[]; lacks: string[] }> = [
    { role: "STAFF", home: "/staff", has: ["Quản lý đơn hàng", "Giao hàng", "Tin nhắn khách hàng"], lacks: ["Quản lý kho LED", "Quản lý người dùng"] },
    { role: "MANAGER", home: "/manager", has: ["Quản lý kho LED", "Quản lý cửa hàng sản phẩm", "Quản lý thẻ sản phẩm"], lacks: ["Quản lý đơn hàng", "Quản lý người dùng"] },
    { role: "DESIGNER", home: "/designer", has: ["Danh sách nhân vật", "Đăng bán"], lacks: ["Quản lý kho LED", "Quản lý người dùng"] },
    { role: "ADMIN", home: "/admin", has: ["Quản lý người dùng", "Quản lý firmware", "Giám sát Endpoint"], lacks: ["Quản lý kho LED", "Danh sách nhân vật"] },
  ];

  for (const { role, home, has, lacks } of roleMenus) {
    test(`D2 · ${role} vào trang chủ riêng và thấy đúng menu`, async ({ page, api, step }) => {
      await enterAs(page, api, role);

      await step(`${role} mở ${home}`, async () => {
        await page.goto(home);
        await expect(page).toHaveURL(new RegExp(`${home}$`));
        await expect(menu(page)).toBeVisible();
        await settle(page);
      });

      await step("Menu có đủ mục của vai trò", async () => {
        for (const name of has) await expect(menu(page).getByRole("link", { name })).toBeVisible();
      });

      await step("Menu không có mục của vai trò khác", async () => {
        for (const name of lacks) await expect(menu(page).getByRole("link", { name })).toHaveCount(0);
      });
    });
  }

  test("D3 · Vào sai khu vực bị đưa về trang chủ của mình", async ({ page, api, step }) => {
    await enterAs(page, api, "CUSTOMER");
    await step("Khách vào /manager bị đưa về trang chủ", async () => {
      await page.goto("/manager");
      await expect(page).toHaveURL(/\/$/);
    });
  });

  test("D3b · Nhân viên vào khu của Manager bị đưa về /staff", async ({ page, api, step }) => {
    await enterAs(page, api, "STAFF");
    await step("Staff vào /manager/inventory", async () => {
      await page.goto("/manager/inventory");
      await expect(page).toHaveURL(/\/staff$/);
      await settle(page);
    });
  });

  test("D3c · Manager không có quyền Đơn nhân vật, nhưng dùng chung hàng chờ của Staff", async ({ page, api, step }) => {
    await enterAs(page, api, "MANAGER");
    await step("Manager vào /manager/character-orders bị đưa về /manager", async () => {
      await page.goto("/manager/character-orders");
      await expect(page).toHaveURL(/\/manager$/);
    });

    await step("Manager vào được /staff/commissions (ngoại lệ có chủ đích)", async () => {
      await page.goto("/staff/commissions");
      await expect(page).toHaveURL(/\/staff\/commissions$/);
      await settle(page);
    });

    await step("Manager vào /staff/orders bị đưa về /manager", async () => {
      await page.goto("/staff/orders");
      await expect(page).toHaveURL(/\/manager$/);
    });
  });

  test("D4 · Đăng xuất xoá phiên; nhân viên mở trang khách bị đưa về khu làm việc", async ({ page, api, step }) => {
    await enterAs(page, api, "STAFF");

    await step("Nhân viên mở trang khách (/profile) bị đưa về /staff", async () => {
      await page.goto("/profile");
      await expect(page).toHaveURL(/\/staff$/);
      await expect(menu(page)).toBeVisible();
    });

    await step("Bấm Đăng xuất ở thanh bên", async () => {
      await menu(page).getByRole("button", { name: "Đăng xuất" }).click();
      await expect(page).toHaveURL(/\/$/);
      await settle(page);
    });

    await step("Phiên đã bị xoá và khu nội bộ lại bị chặn", async () => {
      expect(await readStorage(page, SESSION_STORAGE_KEYS.session)).toBeNull();
      expect(await readStorage(page, SESSION_STORAGE_KEYS.refresh)).toBeNull();
      const cookies = await page.context().cookies();
      expect(cookies.find((cookie) => cookie.name === "access_token")).toBeUndefined();
      await page.goto("/staff");
      await expect(page).toHaveURL(/\/$/);
    });
  });
});
