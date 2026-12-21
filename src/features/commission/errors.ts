import { ApiError } from "@/api_client/core/ApiError";
import { CancelError } from "@/api_client/core/CancelablePromise";
import { getApiErrorMessage } from "@/lib/api/auth";

export function isRequestCancelled(failure: unknown): boolean {
  return (
    failure instanceof CancelError ||
    Boolean((failure as { isCancelled?: boolean } | null)?.isCancelled)
  );
}

/** Chuyển mã lỗi nghiệp vụ Commission của backend thành câu dễ hiểu; còn lại dùng message backend trả về. */
export function commissionErrorMessage(failure: unknown, fallback: string) {
  const code = failure instanceof ApiError ? (failure.body as { code?: string } | undefined)?.code : undefined;
  switch (code) {
    case "COMMISSION_STAFF_LOCKED":
      return "Chỉ nhân viên được giao yêu cầu thiết kế này mới thực hiện được thao tác này.";
    case "COMMISSION_OWNERSHIP_MISMATCH":
      return "Bạn không có quyền với yêu cầu thiết kế này.";
    case "INVALID_COMMISSION_STATUS_TRANSITION":
      return "Trạng thái yêu cầu thiết kế đã thay đổi nên thao tác không còn hợp lệ. Nội dung sẽ được tải lại.";
    case "PAYMENT_SESSION_NOT_CANCELLABLE":
      return "Phiên thanh toán không thể hủy (có thể đã thanh toán hoặc đã hết hạn).";
    case "CHARACTER_TYPE_NOT_ALLOWED_FOR_COMMISSION":
      return "Chỉ nhân vật thiết kế theo yêu cầu, thuộc đơn này hoặc chưa gắn với đơn khác, mới được nộp làm bản nháp.";
    case "DESIGN_CRITERION_ALREADY_EXISTS":
      return "Tiêu chí này đã có trong danh sách.";
    case "SKILL_POINTS_LOCKED":
      return "Điểm đã lưu không rút lại được. Hãy tải lại trang để xem điểm mới nhất.";
    case "SKILL_POINTS_EXCEEDED":
      return "Đã cộng quá số điểm kỹ năng đang có. Hãy tải lại trang rồi chia lại.";
    case "DESIGN_CRITERION_NOT_FOUND":
      return "Tiêu chí này không còn trong danh sách. Hãy tải lại trang.";
    default:
      const message = getApiErrorMessage(failure, fallback);
      return /[À-ỹĐđ]/.test(message) ? message : fallback;
  }
}
