// Dữ liệu mẫu cho test. Hình dạng khớp phản hồi thật của backend (swagger.json, `{ data: ... }`).

export type Role = "CUSTOMER" | "STAFF" | "MANAGER" | "DESIGNER" | "ADMIN";

export interface TestUser {
  accountId: number;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
}

export const USERS: Record<Role, TestUser> = {
  CUSTOMER: { accountId: 101, email: "mai.khach@example.test", name: "Mai Khách", phone: "0901234567", role: "CUSTOMER" },
  STAFF: { accountId: 201, email: "staff@example.test", name: "Nhân Viên Staff", phone: null, role: "STAFF" },
  MANAGER: { accountId: 301, email: "manager@example.test", name: "Quản Lý Manager", phone: null, role: "MANAGER" },
  DESIGNER: { accountId: 401, email: "designer@example.test", name: "Nhà Thiết Kế", phone: null, role: "DESIGNER" },
  ADMIN: { accountId: 501, email: "admin@example.test", name: "Quản Trị Admin", phone: null, role: "ADMIN" },
};

/** Mật khẩu hợp lệ theo quy tắc backend; chỉ dùng trong test với API giả lập. */
export const SAMPLE_PASSWORD = "Password123!";

export const profileOf = (user: TestUser) => ({
  accountId: user.accountId,
  name: user.name,
  email: user.email,
  phone: user.phone,
  avatar: null,
  roles: [user.role],
});

export interface SubscriptionFixture {
  subscriptionId: number;
  productId: number;
  orderId: number | null;
  planCode: string;
  planName: string;
  isLifetime: boolean;
  durationDays: number | null;
  allAccessCharacters: boolean;
  maxCommissionRevisions: number;
  remainingCommissionRevisions: number;
  maxMobileProfiles: number;
  activatedAt: string;
  expiresAt: string | null;
  paidPrice: number | null;
}

export function subscription(overrides: Partial<SubscriptionFixture> = {}): SubscriptionFixture {
  return {
    subscriptionId: 1,
    productId: 16,
    orderId: 42,
    planCode: "VIP_LIFETIME",
    planName: "Gói Hội Viên Mở Khóa Toàn Bộ Nhân Vật",
    isLifetime: true,
    durationDays: null,
    allAccessCharacters: true,
    maxCommissionRevisions: 0,
    remainingCommissionRevisions: 0,
    maxMobileProfiles: 3,
    activatedAt: "2026-11-01T08:00:00Z",
    expiresAt: null,
    paidPrice: 999999,
    ...overrides,
  };
}

export const benefitsOf = (active: SubscriptionFixture[]) => ({
  hasActiveSubscription: active.length > 0,
  allAccessCharacters: active.some((plan) => plan.allAccessCharacters),
  defaultMobileProfiles: 3,
  maxMobileProfiles: Math.max(3, ...active.map((plan) => plan.maxMobileProfiles)),
  defaultCommissionRevisions: 1,
  maxCommissionRevisions: 1 + Math.max(0, ...active.map((plan) => plan.maxCommissionRevisions)),
  upgradeCreditAvailable: 0,
  activeSubscriptions: active,
  subscriptionHistory: [],
});
