const TERMINAL = new Set(["COMPLETED", "CANCELLED", "EXPIRED"]);
const DESIGNER_STATUSES = new Set([
  "IN_PROGRESS", "INTERNAL_REVIEW", "INTERNAL_REVISION_REQUIRED",
  "PREVIEW_DELIVERED", "AWAITING_EXTRA_PAYMENT", "AWAITING_ESTIMATE",
]);

export function canReassignCommission(status: string, role?: string) {
  return (role === "MANAGER" || role === "ADMIN") && !TERMINAL.has(status);
}

export function canReassignDesigner(detail: { status: string; assignedDesignerId?: number | null }) {
  return detail.assignedDesignerId != null && DESIGNER_STATUSES.has(detail.status);
}

export function buildCommissionReassignment(
  values: { staffId: string; designerId: string; reason: string },
  detail: { status: string; assignedStaffId?: number | null; assignedDesignerId?: number | null },
) {
  const reason = values.reason.trim();
  if (TERMINAL.has(detail.status)) throw new Error("Yêu cầu đã kết thúc, không thể đổi người phụ trách.");
  if (!reason || reason.length > 500) throw new Error("Nhập lý do thay đổi, tối đa 500 ký tự.");
  if (!values.staffId && !values.designerId) throw new Error("Chọn ít nhất một người phụ trách cần thay đổi.");
  const parseId = (value: string) => {
    const id = Number(value);
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id)) throw new Error("Mã nhân viên phải là số nguyên dương hợp lệ.");
    return id;
  };
  const staffId = values.staffId ? parseId(values.staffId) : undefined;
  const designerId = values.designerId ? parseId(values.designerId) : undefined;
  if (staffId !== undefined && staffId === detail.assignedStaffId) throw new Error("Nhân viên này đang phụ trách yêu cầu. Vui lòng chọn người khác.");
  if (designerId !== undefined && (!canReassignDesigner(detail) || designerId === detail.assignedDesignerId)) {
    throw new Error("Không thể chuyển yêu cầu cho họa sĩ này ở trạng thái hiện tại.");
  }
  return { ...(staffId !== undefined && { staffId }), ...(designerId !== undefined && { designerId }), reason };
}
