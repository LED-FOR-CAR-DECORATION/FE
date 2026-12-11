import { ROUTES, canAccess, getRoleHomePath } from "@/config/routes";
import type { UserRole } from "./types";

/**
 * Chỉ nhận đường dẫn trong chính website. Để trình duyệt tự phân giải rồi so origin, vì nó coi dấu gạch ngược
 * như gạch xuôi và bỏ qua ký tự tab/xuống dòng nên so chuỗi thô sẽ lọt link ra ngoài.
 */
export function safeRedirect(value: string | null, origin: string): string {
  if (!value?.startsWith("/")) return ROUTES.home;
  const url = new URL(value, origin);
  if (url.origin !== origin || url.pathname.startsWith("//")) return ROUTES.home;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Chỉ quay lại `redirectTo` khi vai trò được phép vào; còn lại về trang chủ vai trò. */
export function destinationAfterSignIn(role: UserRole, redirectTo: string): string {
  const path = redirectTo.split(/[?#]/)[0];
  return path !== ROUTES.home && canAccess(role, path) ? redirectTo : getRoleHomePath(role);
}

/** Giữ `returnUrl` khi chuyển qua lại giữa đăng nhập và đăng ký. */
export const withReturnUrl = (path: string, redirectTo: string) =>
  redirectTo === ROUTES.home ? path : `${path}?returnUrl=${encodeURIComponent(redirectTo)}`;
