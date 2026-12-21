// Thông báo hạn bản vẽ. Hàm thuần; danh sách do BE tính từ hạn hiện tại của từng yêu cầu.

export type DeadlineAlert = {
  commissionId: number;
  title: string;
  status: string;
  slaDueAt: string;
  overdue: boolean;
  designerName?: string | null;
};

/** Đổi khi hạn mới, chuyển sang quá hạn hoặc chuyển người chịu trách nhiệm, để báo lại một lần nữa. */
export const alertKey = ({ commissionId, slaDueAt, status, overdue }: DeadlineAlert) =>
  [commissionId, slaDueAt, status === "INTERNAL_REVIEW" ? "review" : "draw", overdue ? "late" : "soon"].join("|");

export function alertTitle({ status, overdue }: DeadlineAlert): string {
  const task = status === "INTERNAL_REVIEW" ? "duyệt bản vẽ" : status === "INTERNAL_REVISION_REQUIRED" ? "nộp bản chỉnh sửa" : "nộp bản vẽ";
  return `${overdue ? "Quá hạn" : "Sắp đến hạn"} ${task}`;
}

/** "Trễ 3 giờ", "Còn 25 phút". */
export function alertTime(slaDueAt: string, nowMs: number): string {
  const diff = Date.parse(slaDueAt) - nowMs;
  const minutes = Math.max(1, Math.floor(Math.abs(diff) / 60_000));
  const amount = minutes < 60 ? `${minutes} phút` : minutes < 1440 ? `${Math.floor(minutes / 60)} giờ` : `${Math.floor(minutes / 1440)} ngày`;
  return `${diff <= 0 ? "Trễ" : "Còn"} ${amount}`;
}

/** Câu báo nổi cho các thông báo mới. */
export function newAlertsMessage(alerts: readonly DeadlineAlert[]): string {
  if (alerts.length === 1) return `${alertTitle(alerts[0])}: ${alerts[0].title}`;
  const late = alerts.filter((alert) => alert.overdue).length;
  const soon = alerts.length - late;
  return [late > 0 && `${late} yêu cầu quá hạn`, soon > 0 && `${soon} yêu cầu sắp đến hạn`].filter(Boolean).join(", ");
}
