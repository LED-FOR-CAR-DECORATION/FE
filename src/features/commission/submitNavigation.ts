import { ROUTES, commissionPaymentPath } from "@/config/routes";

/** Chuyển trang mềm (router.replace) chưa xong sau chừng này thì chuyển cứng bằng window.location. */
export const SUBMIT_NAVIGATION_FALLBACK_MS = 4_000;
/** Gửi lâu hơn chừng này thì báo khách kiểm tra danh sách, tránh bấm gửi lại tạo trùng yêu cầu. */
export const SUBMIT_SLOW_NOTICE_MS = 20_000;

/**
 * Trang đích sau khi BE đã tạo commission (POST /api/commissions → `{ data: { commissionId } }`).
 * Nếu phản hồi thiếu id hợp lệ thì về danh sách: yêu cầu đã được tạo, gửi lại sẽ tạo trùng.
 */
export function commissionSubmitDestination(data: { commissionId?: unknown } | null | undefined): string {
  const id = Number(data?.commissionId);
  return Number.isSafeInteger(id) && id > 0 ? commissionPaymentPath(id) : ROUTES.profile.commissions;
}
