import type { Page } from "@playwright/test";
import { mockAuthBackend, mockCustomerBasics, SCENARIO } from "../support/backend";
import { SAMPLE_PASSWORD, USERS } from "../support/fixtures";
import { signInAs } from "../support/session";
import { ok, type MockApi } from "../support/mockApi";
import { expect, test } from "../support/test";
import { guideShooter } from "./shot";

// Luồng 1: khách mua hàng. Cửa hàng đọc dữ liệu thật từ API dev; tài khoản, giỏ hàng, đơn và thanh toán là dữ liệu mẫu.
test.use({ apiMode: "store" });

interface Product {
  productId: number;
  productName: string;
  productType: string;
  basePrice: number;
  thumbnailUrl: string;
  stockQuantity: number;
}

const ADDRESS = {
  addressId: 7,
  recipientName: "Nguyễn Minh Anh",
  recipientPhone: "0901234567",
  fullAddress: "12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, Thành phố Hồ Chí Minh",
  latitude: 10.7743,
  longitude: 106.7032,
  isDefault: true,
};

/** Ảnh QR VietQR minh hoạ, chỉ chứa số tài khoản và nội dung mẫu. */
const QR_URL = (amount: number) => `https://qr.sepay.vn/img?acc=0123456789&bank=MBBank&amount=${amount}&des=LUMINTRA%20ORD5001`;

/** Backend giả lập có trạng thái cho giỏ hàng, đơn và phiên thanh toán. */
function mockShopping(api: MockApi, product: Product) {
  let inCart = false;
  let ordered = false;
  let paid = false;
  const now = () => new Date().toISOString();

  const cart = () => ({
    cartId: 1,
    updatedAt: now(),
    items: inCart
      ? [
          {
            cartItemId: 11,
            productId: product.productId,
            productName: product.productName,
            productType: product.productType,
            thumbnailUrl: product.thumbnailUrl,
            quantity: 1,
            unitPrice: product.basePrice,
            subtotal: product.basePrice,
            isAvailable: true,
            requiresShipping: true,
            maxQuantity: product.stockQuantity,
            availableStock: product.stockQuantity,
            addedAt: now(),
          },
        ]
      : [],
    stockAdjustments: [],
  });

  const detail = () => ({
    orderId: 5001,
    orderType: "PHYSICAL",
    status: paid ? "PROCESSING" : "PENDING_PAYMENT",
    subtotal: product.basePrice,
    shippingFee: 0,
    totalAmount: product.basePrice,
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    createdAt: now(),
    items: [
      {
        orderItemId: 1,
        productId: product.productId,
        productName: product.productName,
        productType: product.productType,
        thumbnailUrl: product.thumbnailUrl,
        unitPrice: product.basePrice,
        quantity: 1,
        subtotal: product.basePrice,
      },
    ],
    delivery: {
      carrier: "AHAMOVE",
      recipientName: ADDRESS.recipientName,
      recipientPhone: ADDRESS.recipientPhone,
      fullAddress: ADDRESS.fullAddress,
      latitude: ADDRESS.latitude,
      longitude: ADDRESS.longitude,
      deliveryStatus: "PENDING",
      deliveryAttemptCount: 0,
      maxDeliveryAttempts: 3,
    },
    payment: {
      paymentGateway: "SEPAY",
      status: paid ? "SUCCEEDED" : "PENDING",
      paymentContent: "LUMINTRA ORD5001",
      qrCodeUrl: QR_URL(product.basePrice),
      bankAccount: "0123456789",
      bankName: "MB Bank",
      expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      paidAmount: paid ? product.basePrice : null,
      paidAt: paid ? now() : null,
    },
  });

  const session = () => ({
    paymentId: 9001,
    paymentCode: "LUMINTRA ORD5001",
    targetType: "ORDER",
    targetId: 5001,
    gateway: "SEPAY",
    qrUrl: QR_URL(product.basePrice),
    bankName: "MB Bank",
    accountNumber: "0123456789",
    accountName: "CONG TY LUMINTRA",
    amount: product.basePrice,
    status: paid ? "SUCCEEDED" : "PENDING",
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    paidAt: paid ? now() : null,
    createdAt: now(),
  });

  api
    // Server thật đòi token hợp lệ cho gợi ý theo giỏ hàng, nên giả lập để tránh 401 làm app coi phiên hết hạn.
    .on("GET /api/store/products/recommendations/cart", ok([]))
    .on("GET /api/cart", () => ok(cart()))
    .on("POST /api/cart/items", () => {
      inCart = true;
      return ok(cart());
    })
    .on("DELETE /api/cart", () => {
      inCart = false;
      return ok(null);
    })
    .on("GET /api/users/me/addresses", ok([ADDRESS]))
    .on("POST /api/orders/checkout", () => {
      ordered = true;
      inCart = false;
      return ok({
        orderId: 5001,
        paymentId: 9001,
        paymentGateway: "SEPAY",
        totalAmount: product.basePrice,
        status: "PENDING_PAYMENT",
        expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      });
    })
    .on("GET /api/orders/:id", () => ok(detail()))
    .on("GET /api/orders", () =>
      ok(
        ordered
          ? [
              {
                orderId: 5001,
                orderType: "PHYSICAL",
                status: paid ? "PROCESSING" : "PENDING_PAYMENT",
                totalAmount: product.basePrice,
                totalItems: 1,
                primaryProductName: product.productName,
                primaryProductThumbnail: product.thumbnailUrl,
                createdAt: now(),
                detail: detail(),
              },
            ]
          : [],
      ),
    )
    .on("GET /api/payments/:code", () => ok(session()));

  return {
    /** Mô phỏng SePay báo đã nhận tiền. */
    markPaid: () => {
      paid = true;
    },
  };
}

async function pickProduct(page: Page): Promise<Product> {
  const response = await page.request.get("https://dev-api.lumintra.shop/api/store/products?size=20");
  const products = ((await response.json()) as { data: Product[] }).data;
  const led = products.find((item) => item.productType === "LED" && item.stockQuantity > 0);
  if (!led) throw new Error("Cửa hàng dev không có sản phẩm LED còn hàng để chụp.");
  return led;
}

test("Luồng 1 · Khách mua hàng", async ({ page, api }) => {
  const shoot = guideShooter(page, "01-mua-hang");
  const product = await pickProduct(page);
  const backend = mockAuthBackend(api);
  mockCustomerBasics(api);
  api.allowEmptyLists();
  const shopping = mockShopping(api, product);

  // 1. Đăng ký, xác thực email, đăng nhập
  await page.goto("/register?returnUrl=%2Fproducts");
  await shoot("01-dang-ky");
  await page.getByLabel("Email").fill(SCENARIO.newCustomer);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(SAMPLE_PASSWORD);
  await page.getByLabel("Xác nhận mật khẩu").fill(SAMPLE_PASSWORD);
  await shoot("02-dang-ky-da-dien");
  await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Xác thực email" })).toBeVisible();
  await page.getByLabel(/Mã OTP gửi tới/).fill(SCENARIO.otp);
  await shoot("03-xac-thuc-otp");
  await page.getByRole("button", { name: "Xác thực email" }).click();
  await expect(page).toHaveURL(/\/products$/);
  // Các lần tải lại trang sau đó dùng phiên dựng sẵn, giống người dùng vừa đăng nhập xong.
  const customer = { ...USERS.CUSTOMER, email: SCENARIO.newCustomer, name: "Nguyễn Minh Anh" };
  backend.current = customer;
  await page.evaluate(() => localStorage.clear());
  await page.context().clearCookies();
  await signInAs(page, customer);
  await page.goto("/products");

  // 2. Cửa hàng và chi tiết sản phẩm
  await page.waitForLoadState("networkidle");
  await shoot("04-cua-hang");
  await page.getByRole("button", { name: /Thiết bị LED/i }).first().click();
  await expect(page.locator(`a[href="/products/${product.productId}"]`).first()).toBeVisible();
  await shoot("04b-loc-thiet-bi-led");
  await page.locator(`a[href="/products/${product.productId}"]`).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await shoot("05-chi-tiet-san-pham");
  await page.getByRole("button", { name: /Thêm vào giỏ|Thêm giỏ/ }).first().click();
  await page.waitForTimeout(500);
  await shoot("06-chon-so-luong");
  await page.getByRole("dialog").getByRole("button", { name: "Thêm vào giỏ hàng" }).click();
  await page.waitForTimeout(800);
  await shoot("06b-da-them-vao-gio");

  // 3. Giỏ hàng và thanh toán
  await page.goto("/cart");
  await expect(page.getByText(product.productName).first()).toBeVisible();
  await shoot("07-gio-hang");
  await page.getByLabel(/Chọn tất cả/).check();
  await expect(page.getByRole("button", { name: /Mua hàng \(1\)/ })).toBeEnabled();
  await shoot("07b-chon-san-pham");
  await page.getByRole("button", { name: /Mua hàng \(1\)/ }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByText(ADDRESS.fullAddress).first()).toBeVisible();
  await shoot("08-thanh-toan-dia-chi");
  await page.getByRole("checkbox").first().check();
  await shoot("09-thanh-toan-dong-y-dieu-khoan");
  await page.getByRole("button", { name: /Thanh toán|Đặt hàng|Xác nhận/ }).last().click();
  await expect(page).toHaveURL(/\/checkout\/result/);

  // 4. Trang thanh toán SePay/VietQR rồi đơn hàng
  await shoot("10-thanh-toan-sepay");
  shopping.markPaid();
  await page.goto("/profile/orders");
  await expect(page.getByText(product.productName).first()).toBeVisible();
  await shoot("11-danh-sach-don-hang");
  await page.getByText(product.productName).first().click();
  await page.waitForTimeout(500);
  await shoot("12-chi-tiet-don-hang", { full: true });
});
