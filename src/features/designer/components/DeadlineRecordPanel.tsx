"use client";

import { useEffect, useState } from "react";
import LateFlagBadge from "@/features/commission/components/LateFlagBadge";
import { onTimeLabel, type DeadlineRecord } from "@/features/commission/designerFacts";
import { commissionErrorMessage, isRequestCancelled } from "@/features/commission/errors";
import { getMyDeadlineRecord } from "@/features/commission/services/management-commission.api";

/** Tỉ lệ đúng hạn và số lần trễ của chính họa sĩ. */
export default function DeadlineRecordPanel() {
  const [record, setRecord] = useState<DeadlineRecord | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const query = getMyDeadlineRecord();
    query.then(({ data }) => { if (active) setRecord(data); })
      .catch((failure) => {
        if (active && !isRequestCancelled(failure)) setError(commissionErrorMessage(failure, "Không tải được tỉ lệ đúng hạn."));
      });
    return () => { active = false; query.cancel(); };
  }, []);

  return (
    <section aria-label="Đúng hạn" className="neo-box-no-hover space-y-2 bg-white p-4 text-sm sm:p-5">
      <h2 className="text-base font-black text-black">Đúng hạn</h2>
      {error ? (
        <p role="alert" className="text-xs font-bold text-red-700">{error}</p>
      ) : record === null ? (
        <p role="status" className="text-xs font-bold text-black/70">Đang tải tỉ lệ đúng hạn…</p>
      ) : (
        <p className="flex flex-wrap items-center gap-2 font-bold text-primary-ink">
          <span className="first-letter:uppercase">{onTimeLabel(record)}</span>
          <LateFlagBadge count={record.lateFlags} />
        </p>
      )}
      <p className="text-xs font-medium text-black/65">
        Bạn có 2 ngày để vẽ từ lúc được phân công, sau đó nhân viên có 1 ngày để duyệt. Vòng sửa theo yêu cầu của khách tính theo thời gian bạn đã ước tính. Mỗi lần trễ bị ghi nhận 1 lần và khách được tặng 1 lượt sửa.
      </p>
    </section>
  );
}
