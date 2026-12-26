// Ba tiêu chí gợi ý họa sĩ: kỹ năng, số việc đang làm, tỉ lệ đúng hạn. Hàm thuần; thứ tự do BE xếp.
import type { DesignerOption } from "./services/management-commission.api";

export type DeadlineRecord = {
  /** Số yêu cầu đã nộp bản vẽ hoặc đã trễ hạn. */
  ratedCommissions?: number;
  onTimeCommissions?: number;
  /** Phần trăm làm tròn xuống; null khi chưa có yêu cầu nào. */
  onTimeRate?: number | null;
  /** Số lần trễ hạn vẽ. */
  lateFlags?: number;
};

export function onTimeLabel({ ratedCommissions, onTimeCommissions, onTimeRate }: DeadlineRecord): string {
  return ratedCommissions && typeof onTimeRate === "number"
    ? `đúng hạn ${onTimeRate}% (${onTimeCommissions ?? 0}/${ratedCommissions})`
    : "chưa có dữ liệu đúng hạn";
}

export function designerFacts(designer: DesignerOption, requested: number): string {
  return [
    requested > 0 && `${designer.matchedPoints ?? 0} điểm`,
    requested > 1 && `khớp ${designer.matchedCriteria ?? 0}/${requested} tiêu chí`,
    designer.activeCommissions !== undefined &&
      (designer.activeCommissions > 0 ? `đang làm ${designer.activeCommissions} yêu cầu` : "chưa có việc"),
    // BE cũ chưa trả số liệu này thì không khẳng định gì.
    designer.ratedCommissions !== undefined && onTimeLabel(designer),
  ].filter(Boolean).join(" · ");
}

/** "2/4 lượt (gồm 1 lượt tặng do trễ hạn)" */
export function revisionQuotaLabel(used = 0, max = 0, lateBonus = 0): string {
  return `${used}/${max}${lateBonus > 0 ? ` (gồm ${lateBonus} lượt tặng do trễ hạn)` : ""}`;
}
