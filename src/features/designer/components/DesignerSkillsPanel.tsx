"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import CriteriaPicker from "@/features/commission/components/CriteriaPicker";
import { commissionErrorMessage, isRequestCancelled } from "@/features/commission/errors";
import { listDesignCriteria, listMyCriteria, saveMyCriteria, type DesignCriterion } from "@/features/commission/services/design-criteria.api";

const sameIds = (a: number[], b: number[]) => a.length === b.length && a.every((id) => b.includes(id));

export default function DesignerSkillsPanel() {
  const [criteria, setCriteria] = useState<DesignCriterion[] | null>(null);
  const [saved, setSaved] = useState<number[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const all = listDesignCriteria();
    const mine = listMyCriteria();
    Promise.all([all, mine])
      .then(([{ data: options }, { data: own }]) => {
        if (!active) return;
        const ids = (own ?? []).map((item) => item.criterionId);
        setCriteria(options ?? []);
        setSaved(ids);
        setSelected(ids);
      })
      .catch((failure) => {
        if (active && !isRequestCancelled(failure)) setError(commissionErrorMessage(failure, "Không tải được danh sách tiêu chí."));
      });
    return () => { active = false; all.cancel(); mine.cancel(); };
  }, [reload]);

  async function save() {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await saveMyCriteria(selected);
      const ids = data.map((item) => item.criterionId);
      setSaved(ids);
      setSelected(ids);
      setNotice("Đã lưu kỹ năng của bạn.");
    } catch (failure) {
      setError(commissionErrorMessage(failure, "Không lưu được kỹ năng."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-black text-black">Kỹ năng của tôi</h1>
        <p className="mt-1 text-sm font-medium text-black/70">
          Chọn những tiêu chí bạn làm tốt. Khi phân công, họa sĩ khớp nhiều tiêu chí được gợi ý trước.
        </p>
      </header>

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

        {criteria === null ? (
          !error && (
            <p role="status" className="flex items-center gap-2 py-4 text-xs font-bold text-black/70">
              <Loader2 size={14} className="animate-spin" /> Đang tải tiêu chí…
            </p>
          )
        ) : criteria.length === 0 ? (
          <p className="py-4 text-sm font-medium text-black/65">Quản lý chưa tạo tiêu chí nào.</p>
        ) : (
          <>
            <CriteriaPicker criteria={criteria} selected={selected} disabled={busy}
              onChange={(ids) => { setSelected(ids); setNotice(""); }} />
            <div className="flex flex-wrap items-center gap-3 border-t-2 border-black/15 pt-4">
              <button type="button" onClick={() => void save()} disabled={busy || sameIds(saved, selected)}
                className="btn-primary min-h-11 px-4 text-xs font-black disabled:cursor-not-allowed disabled:opacity-50">
                {busy ? "Đang lưu…" : "Lưu kỹ năng"}
              </button>
              <p role="status" className="text-xs font-bold text-black/70">{notice || `Đã chọn ${selected.length}/${criteria.length}`}</p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
