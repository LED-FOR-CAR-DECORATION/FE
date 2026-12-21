import type { DesignerOption } from "../services/management-commission.api";

/** Dòng mô tả một họa sĩ khi phân công: khớp bao nhiêu tiêu chí, đang làm bao nhiêu yêu cầu. */
export default function DesignerMatch({ designer, requested }: { designer: DesignerOption; requested: number }) {
  const names = designer.criteria?.map((item) => item.name).join(", ");
  const facts = [
    requested > 0 && `Khớp ${designer.matchedCriteria ?? 0}/${requested} tiêu chí`,
    designer.activeCommissions !== undefined &&
      (designer.activeCommissions > 0 ? `đang làm ${designer.activeCommissions} yêu cầu` : "chưa có việc"),
  ].filter(Boolean).join(" · ");
  return (
    <span className="block text-[11px] font-medium text-black/65">
      {facts && <span className="block font-bold text-primary-ink first-letter:uppercase">{facts}</span>}
      <span className="block break-words">{names || "Chưa chọn tiêu chí"}</span>
    </span>
  );
}
