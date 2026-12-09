import { API_ORIGIN } from "../support/mockApi";
import { expect, settle, test } from "../support/test";

// Trang công khai đọc dữ liệu cửa hàng thật từ API dev; chỉ kiểm tra cấu trúc, không so tên sản phẩm cụ thể.
test.use({ apiMode: "store" });

test.describe("A. Khách vãng lai", () => {
  test.beforeAll(async ({ request }) => {
    const response = await request.get(`${API_ORIGIN}/api/store/products`, { timeout: 15_000 }).catch(() => undefined);
    test.skip(!response?.ok(), "API dev không truy cập được, bỏ qua các luồng dùng dữ liệu thật.");
  });

  test("A1 · Trang chủ và thanh điều hướng", async ({ page, step, isMobile }) => {
    await step("Mở trang chủ", async () => {
      await page.goto("/");
      await settle(page);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });

    if (isMobile) {
      await step("Mở menu điện thoại", async () => {
        await page.getByRole("button", { name: "Mở trình đơn" }).click();
        await expect(page.getByRole("link", { name: "Gói hội viên" }).first()).toBeVisible();
      });
    } else {
      await step("Thanh điều hướng đủ mục", async () => {
        for (const name of ["Cửa hàng", "Gói hội viên", "Giới thiệu", "Thiết kế riêng"]) {
          await expect(page.getByRole("link", { name }).first()).toBeVisible();
        }
      });
    }

    await step("Khách chưa đăng nhập thấy nút Đăng nhập và Đăng ký", async () => {
      await expect(page.getByRole("link", { name: "Đăng nhập" }).first()).toBeVisible();
      await expect(page.getByRole("link", { name: "Đăng ký" }).first()).toBeVisible();
    });
  });

  const infoPages = [
    ["/about", "Về chúng tôi"],
    ["/support", "Hỗ trợ kỹ thuật"],
    ["/shipping-returns", "Vận chuyển & đổi trả"],
    ["/terms", "Điều khoản dịch vụ"],
    ["/privacy", "Chính sách bảo mật"],
    ["/contact", "Liên hệ"],
  ] as const;

  test("A2 · Các trang thông tin và chính sách", async ({ page, step }) => {
    for (const [path, heading] of infoPages) {
      await step(`Trang ${heading}`, async () => {
        await page.goto(path);
        await settle(page);
        await expect(page.getByRole("heading", { level: 1 }).first()).toContainText(heading.split(" ")[0]);
        await expect(page).toHaveTitle(new RegExp(heading.replace("&", "&")));
      });
    }
  });

  test("A3 · Cửa hàng: xem danh sách, lọc theo giá, mở chi tiết", async ({ page, step }) => {
    await step("Danh sách sản phẩm tải được", async () => {
      await page.goto("/products");
      await expect(page.getByRole("link", { name: /VND|Miễn phí/ }).first()).toBeVisible();
      await settle(page);
    });

    await step("Lọc theo khoảng giá hiện nhãn bộ lọc", async () => {
      await page.getByLabel("Giá tối đa").fill("300000");
      await expect(page.getByRole("button", { name: "Bỏ lọc khoảng giá" })).toBeVisible();
    });

    await step("Bỏ lọc trở về đầy đủ", async () => {
      await page.getByRole("button", { name: "Bỏ lọc khoảng giá" }).click();
      await expect(page.getByRole("button", { name: "Bỏ lọc khoảng giá" })).toHaveCount(0);
    });

    await step("Mở trang chi tiết sản phẩm đầu tiên", async () => {
      await page.locator("a[href^='/products/']").first().click();
      await expect(page).toHaveURL(/\/products\/\d+/);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await settle(page);
    });
  });

  test("A4 · Gói hội viên: bậc, xem thử trang trí, thêm giỏ khi chưa đăng nhập", async ({ page, step }) => {
    await step("Bốn gói hội viên kèm huy hiệu bậc", async () => {
      await page.goto("/subscriptions");
      await expect(page.getByRole("heading", { name: /Gói Hội Viên Lumintra/i })).toBeVisible();
      await expect(page.getByRole("button", { name: /Xem trang trí bậc/ }).first()).toBeVisible();
      await settle(page);
    });

    await step("Hộp xem thử trang trí mở ra", async () => {
      await page.getByRole("button", { name: /Xem trang trí bậc/ }).first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
    });

    await step("Esc đóng hộp xem thử", async () => {
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    await step("Thêm giỏ khi chưa đăng nhập sang trang đăng nhập có returnUrl", async () => {
      await page.getByRole("button", { name: /Thêm giỏ/ }).first().click();
      await expect(page).toHaveURL(/\/login\?returnUrl=%2Fsubscriptions/);
    });
  });

  test("A5 · Trang cần đăng nhập đưa khách về trang chủ", async ({ page, step }) => {
    for (const path of ["/cart", "/checkout", "/profile", "/messages", "/profile/orders"]) {
      await step(`Vào ${path} khi chưa đăng nhập`, async () => {
        await page.goto(path);
        await expect(page).toHaveURL(/\/$/);
      });
    }
  });

  test("A6 · Địa chỉ không tồn tại hiện trang 404", async ({ page, step }) => {
    await step("Trang 404 có nút quay về", async () => {
      const response = await page.goto("/khong-ton-tai");
      expect(response?.status()).toBe(404);
      await expect(page.getByText("Không tìm thấy trang")).toBeVisible();
      await expect(page.getByRole("link", { name: "Xem cửa hàng" })).toBeVisible();
    });
  });
});
