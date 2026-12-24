import { designerFacts } from "../designerFacts";
import type { DesignerOption } from "../services/management-commission.api";
import LateFlagBadge from "./LateFlagBadge";

/** Dòng mô tả một họa sĩ khi phân công: điểm ở các tiêu chí cần, số việc đang làm, tỉ lệ đúng hạn, số lần trễ. */
export default function DesignerMatch({ designer, requested }: { designer: DesignerOption; requested: number }) {
  const names = designer.criteria?.map((item) => `${item.name} ${item.points}`).join(", ");
  const facts = designerFacts(designer, requested);
  return (
    <span className="block text-[11px] font-medium text-black/65">
      {facts && <span className="block font-bold text-primary-ink first-letter:uppercase">{facts}</span>}
      <LateFlagBadge count={designer.lateFlags} />
      <span className="block break-words">{names || "Chưa cộng điểm kỹ năng"}</span>
    </span>
  );
}
