import { useAuth } from "@/features/auth/hooks/useAuth";

type StaffAssignment = {
  assignedStaffId?: number | null;
  assignedStaffName?: string | null;
  /** Do BE tính theo employeeId. `user.userId` là accountId nên không so được với `assignedStaffId`. */
  assignedToMe?: boolean;
};

/**
 * Phản chiếu khoá staff phụ trách của backend (COMMISSION_STAFF_LOCKED) để khoá thao tác trước khi gọi API.
 * Backend chưa trả `assignedToMe` thì không khoá gì, để backend tự chặn như trước.
 */
export function useStaffLock(commission: StaffAssignment | null | undefined) {
  const { user } = useAuth();
  const privileged = user?.role === "MANAGER" || user?.role === "ADMIN";
  const notMine = commission?.assignedToMe === false;
  const locked = notMine && !privileged && commission?.assignedStaffId != null;

  return {
    lockedReason: locked
      ? `Đơn này do ${commission?.assignedStaffName || "nhân viên khác"} phụ trách. Chỉ người này, Quản lý hoặc Quản trị viên được xử lý.`
      : undefined,
    /** PostRevisionCardUseCase chỉ nhận đúng staff được gán, Manager/Admin cũng không được bỏ qua. */
    canPostRevisionCard: !notMine,
  };
}
