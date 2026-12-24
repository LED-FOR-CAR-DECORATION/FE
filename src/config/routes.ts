/**
 * Nguồn duy nhất cho đường dẫn trang và quyền vào khu vực nội bộ. Quy chuẩn đặt tên: `docs/routing.md`.
 * Đổi một URL đã phát hành thì thêm chuyển hướng trong `next.config.ts`.
 */
import type { UserRole } from "@/features/auth/types";

export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",

  products: "/products",
  subscriptions: "/subscriptions",
  cart: "/cart",
  checkout: "/checkout",
  checkoutResult: "/checkout/result",
  messages: "/messages",
  /** Tiền tố của trang tạo và thanh toán yêu cầu thiết kế; bản thân nó không phải là trang. */
  commissionsArea: "/commissions",
  newCommission: "/commissions/new",

  about: "/about",
  commissionSla: "/commission-sla",
  contact: "/contact",
  guide: "/guide",
  privacy: "/privacy",
  shippingReturns: "/shipping-returns",
  support: "/support",
  terms: "/terms",

  profile: {
    root: "/profile",
    orders: "/profile/orders",
    subscriptions: "/profile/subscriptions",
    gallery: "/profile/gallery",
    warranty: "/profile/warranty",
    commissions: "/profile/commissions",
  },
  staff: {
    root: "/staff",
    orders: "/staff/orders",
    deliveries: "/staff/deliveries",
    commissions: "/staff/commissions",
    messages: "/staff/messages",
    warranty: "/staff/warranty",
    profile: "/staff/profile",
  },
  manager: {
    root: "/manager",
    inventory: "/manager/inventory",
    store: "/manager/store",
    tags: "/manager/tags",
    warranty: "/manager/warranty",
    characterOrders: "/manager/character-orders",
    commissions: "/manager/commissions",
    commissionPricing: "/manager/commissions/pricing",
    designCriteria: "/manager/commissions/criteria",
  },
  designer: {
    root: "/designer",
    characters: "/designer/characters",
    publish: "/designer/publish",
    commissions: "/designer/commissions",
    studio: "/designer/studio",
    skills: "/designer/skills",
  },
  admin: {
    root: "/admin",
    users: "/admin/users",
    newUser: "/admin/users/new",
    firmware: "/admin/firmware",
    monitoring: "/admin/monitoring",
  },
} as const;

type Id = string | number;

export const productPath = (productId: Id) => `${ROUTES.products}/${productId}`;
/** Thư viện mở sẵn tác phẩm của một yêu cầu thiết kế đã hoàn thành. */
export const galleryArtworkPath = (commissionId: Id) => `${ROUTES.profile.gallery}?commissionId=${commissionId}`;
export const orderPath = (orderId: Id) => `${ROUTES.profile.orders}/${orderId}`;
export const commissionPaymentPath = (commissionId: Id) => `/commissions/${commissionId}/payment`;
export const messagesPath = (commissionId: Id) => `${ROUTES.messages}?commissionId=${commissionId}`;
export const myCommissionPath = (commissionId: Id) => `${ROUTES.profile.commissions}?commissionId=${commissionId}`;
export const staffMessagesPath = (commissionId: Id) => `${ROUTES.staff.messages}?commissionId=${commissionId}`;
export const staffOrderPath = (orderId: Id) => `${ROUTES.staff.orders}/${orderId}`;
export const characterOrderPath = (orderId: Id) => `${ROUTES.manager.characterOrders}/${orderId}`;
export const designerCommissionPath = (commissionId: Id) => `${ROUTES.designer.commissions}/${commissionId}`;
export const studioPath = (characterId: Id) => `${ROUTES.designer.studio}/${characterId}`;
export const adminUserPath = (userId: Id) => `${ROUTES.admin.users}/${userId}`;
/** Đăng nhập xong quay lại `returnUrl` nếu vai trò được phép vào trang đó. */
export const loginPath = (returnUrl: string) => `${ROUTES.login}?returnUrl=${encodeURIComponent(returnUrl)}`;

/** Trang chủ của từng vai trò. */
export function getRoleHomePath(role?: UserRole): string {
  switch (role) {
    case "ADMIN":
      // Admins land on system monitoring; there is no separate admin overview page.
      return ROUTES.admin.monitoring;
    case "MANAGER":
      return ROUTES.manager.root;
    case "STAFF":
      return ROUTES.staff.root;
    case "DESIGNER":
      return ROUTES.designer.root;
    default:
      return ROUTES.home;
  }
}

/** Khu vực nội bộ: mọi đường dẫn dưới các tiền tố này đều cần vai trò phù hợp. */
const INTERNAL_AREAS = [ROUTES.staff.root, ROUTES.manager.root, ROUTES.designer.root, ROUTES.admin.root];

/** Mỗi mục gồm chính trang đó và các trang con. Trang chủ vai trò được so khớp riêng. */
const ROLE_SECTIONS: Record<Exclude<UserRole, "CUSTOMER" | "ADMIN">, string[]> = {
  STAFF: [
    ROUTES.staff.orders,
    ROUTES.staff.deliveries,
    ROUTES.staff.commissions,
    ROUTES.staff.messages,
    ROUTES.staff.warranty,
    ROUTES.staff.profile,
  ],
  // Liệt kê từng trang: "Đơn nhân vật" không thuộc quyền Manager.
  MANAGER: [
    ROUTES.manager.inventory,
    ROUTES.manager.store,
    ROUTES.manager.tags,
    ROUTES.manager.warranty,
    ROUTES.manager.commissions,
    ROUTES.manager.commissionPricing,
    // Ngoại lệ có chủ đích: Manager dùng chung hàng chờ yêu cầu thiết kế của Staff, nhưng không có quyền vào phòng chat.
    ROUTES.staff.commissions,
  ],
  DESIGNER: [ROUTES.designer.root],
};

const isWithin = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

export const isInternalPath = (pathname: string) => INTERNAL_AREAS.some((area) => isWithin(pathname, area));

/** Vai trò có được mở `pathname` không. Admin vào mọi trang nội bộ; khách chỉ vào trang ngoài khu nội bộ. */
export function canAccess(role: UserRole | undefined, pathname: string): boolean {
  if (!isInternalPath(pathname)) return role === "CUSTOMER";
  if (!role || role === "CUSTOMER") return false;
  if (role === "ADMIN") return true;
  return pathname === getRoleHomePath(role) || ROLE_SECTIONS[role].some((section) => isWithin(pathname, section));
}
