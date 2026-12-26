"use client";

import DeadlineRecordPanel from "./DeadlineRecordPanel";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import SkillPointsEditor from "@/features/commission/components/SkillPointsEditor";
import { commissionErrorMessage, isRequestCancelled } from "@/features/commission/errors";
import { getMySkills, listDesignCriteria, saveMySkills, type DesignCriterion, type DesignerSkills } from "@/features/commission/services/design-criteria.api";
import { sameAllocation, spentPoints, toAllocation, type PointAllocation } from "@/features/commission/skillPoints";

export default function DesignerSkillsPanel() {
  const [criteria, setCriteria] = useState<DesignCriterion[] | null>(null);
  const [skills, setSkills] = useState<DesignerSkills | null>(null);
  const [points, setPoints] = useState<PointAllocation>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const all = listDesignCriteria();
    const mine = getMySkills();
    Promise.all([all, mine])
      .then(([{ data: options }, { data: own }]) => {
        if (!active) return;
        setCriteria(options ?? []);
        setSkills(own);
        setPoints(toAllocation(own.criteria));
      })
      .catch((failure) => {
        if (active && !isRequestCancelled(failure)) setError(commissionErrorMessage(failure, "Không tải được điểm kỹ năng."));
      });
    return () => { active = false; all.cancel(); mine.cancel(); };
  }, [reload]);

  async function save() {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await saveMySkills(points);
      setSkills(data);
      setPoints(toAllocation(data.criteria));
      setNotice("Đã lưu điểm kỹ năng.");
    } catch (failure) {
      setError(commissionErrorMessage(failure, "Không lưu được điểm kỹ năng."));
    } finally {
      setBusy(false);
    }
  }

  const saved = toAllocation(skills?.criteria);
  const changed = skills !== null && !sameAllocation(points, saved);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-black text-black">Kỹ năng của tôi</h1>
        <p className="mt-1 text-sm font-medium text-black/70">
          Cộng điểm vào những gì bạn làm tốt. Khi phân công, họa sĩ nhiều điểm nhất ở các tiêu chí cần được gợi ý trước.
        </p>
      </header>

      <DeadlineRecordPanel />

      <section className="neo-box-no-hover space-y-4 bg-white p-4 sm:p-5">
        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 border-2 border-red-600 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
            <span>{error}</span>
            {criteria === null && (
              <button type="button" onClick={() => { setError(""); setReload((value) => value + 1); }} className="shrink-0 cursor-pointer underline">
                Thử lại
              </button>
            )}
          </div>
        )}

        {criteria === null || skills === null ? (
          !error && (
            <p role="status" className="flex items-center gap-2 py-4 text-xs font-bold text-black/70">
              <Loader2 size={14} className="animate-spin" /> Đang tải điểm kỹ năng…
            </p>
          )
        ) : criteria.length === 0 ? (
          <p className="py-4 text-sm font-medium text-black/65">Quản lý chưa tạo tiêu chí nào.</p>
        ) : (
          <>
            <SkillPointsEditor criteria={criteria} points={points} saved={saved} total={skills.totalPoints} disabled={busy}
              onChange={(next) => { setPoints(next); setNotice(""); }} />
            <p className="text-xs font-medium text-black/65">
              Mỗi yêu cầu thiết kế hoàn tất được thêm 1 điểm. Bạn đã hoàn tất {skills.completedCommissions} yêu cầu.
            </p>
            <div className="flex flex-wrap items-center gap-3 border-t-2 border-black/15 pt-4">
              <button type="button" onClick={() => void save()} disabled={busy || !changed || spentPoints(points) > skills.totalPoints}
                className="btn-primary min-h-11 px-4 text-xs font-black disabled:cursor-not-allowed disabled:opacity-50">
                {busy ? "Đang lưu…" : "Lưu điểm"}
              </button>
              <p role="status" className="text-xs font-bold text-black/70">{notice || (changed ? "Kiểm tra kỹ trước khi lưu: điểm đã lưu không rút lại được." : "")}</p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
