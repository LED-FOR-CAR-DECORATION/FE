"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import NeoDialog from "@/components/ui/NeoDialog";
import { commissionErrorMessage, isRequestCancelled } from "../errors";
import {
  createDesignCriterion,
  deleteDesignCriterion,
  listDesignCriteria,
  MAX_CRITERION_NAME_LENGTH,
  renameDesignCriterion,
  saveDesignerSkills,
  type DesignCriterion,
} from "../services/design-criteria.api";
import { listCommissionDesigners, type DesignerOption } from "../services/management-commission.api";
import { sameAllocation, spentPoints, toAllocation, type PointAllocation } from "../skillPoints";
import SkillPointsEditor from "./SkillPointsEditor";

type Dialog =
  | { kind: "rename"; criterion: DesignCriterion }
  | { kind: "delete"; criterion: DesignCriterion }
  | { kind: "designer"; designer: DesignerOption };

const input = "min-h-11 w-full border-2 border-black bg-white px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary";

/** Trang quản lý: danh sách tiêu chí dùng chung và điểm kỹ năng của từng họa sĩ. */
export default function DesignCriteriaManager() {
  const [criteria, setCriteria] = useState<DesignCriterion[] | null>(null);
  const [designers, setDesigners] = useState<DesignerOption[]>([]);
  const [name, setName] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftPoints, setDraftPoints] = useState<PointAllocation>({});
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const all = listDesignCriteria();
    const people = listCommissionDesigners();
    Promise.all([all, people])
      .then(([{ data: options }, { data: rows }]) => {
        if (!active) return;
        setCriteria(options ?? []);
        setDesigners([...(rows ?? [])].sort((a, b) => a.fullName.localeCompare(b.fullName, "vi")));
        setLoadError("");
      })
      .catch((failure) => {
        if (active && !isRequestCancelled(failure)) setLoadError(commissionErrorMessage(failure, "Không tải được danh sách tiêu chí."));
      });
    return () => { active = false; all.cancel(); people.cancel(); };
  }, [reload]);

  async function run(action: () => Promise<unknown>, fallback: string, done: () => void) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
      done();
      setReload((value) => value + 1);
    } catch (failure) {
      setError(commissionErrorMessage(failure, fallback));
    } finally {
      setBusy(false);
    }
  }

  function add(event: FormEvent) {
    event.preventDefault();
    const value = name.trim();
    if (value) void run(() => createDesignCriterion(value), "Không thêm được tiêu chí.", () => setName(""));
  }

  function open(next: Dialog) {
    setError("");
    if (next.kind === "rename") setDraftName(next.criterion.name);
    if (next.kind === "designer") setDraftPoints(toAllocation(next.designer.criteria));
    setDialog(next);
  }

  const overspent = dialog?.kind === "designer" && spentPoints(draftPoints) > (dialog.designer.totalPoints ?? 0);

  const unchanged = dialog?.kind === "designer" && sameAllocation(draftPoints, toAllocation(dialog.designer.criteria));

  const close = () => { setDialog(null); setError(""); };

  function confirm() {
    if (!dialog) return;
    if (dialog.kind === "rename") {
      const value = draftName.trim();
      if (value) void run(() => renameDesignCriterion(dialog.criterion.criterionId, value), "Không đổi được tên tiêu chí.", close);
    } else if (dialog.kind === "delete") {
      void run(() => deleteDesignCriterion(dialog.criterion.criterionId), "Không xóa được tiêu chí.", close);
    } else {
      void run(() => saveDesignerSkills(dialog.designer.designerId, draftPoints), "Không lưu được điểm kỹ năng của họa sĩ.", close);
    }
  }

  const errorBox = error && (
    <p role="alert" className="border-2 border-red-600 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{error}</p>
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header>
        <h1 className="text-2xl font-black text-black">Tiêu chí họa sĩ</h1>
        <p className="mt-1 text-sm font-medium text-black/70">
          Nhân viên chọn tiêu chí của yêu cầu, hệ thống gợi ý họa sĩ nhiều điểm nhất ở các tiêu chí đó, rồi xét ít việc hơn và tỉ lệ đúng hạn cao hơn.
        </p>
      </header>

      {loadError && (
        <p role="alert" className="flex items-center justify-between gap-3 border-2 border-red-600 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
          {loadError}
          <button type="button" onClick={() => setReload((value) => value + 1)} className="shrink-0 cursor-pointer underline">Thử lại</button>
        </p>
      )}

      {criteria === null ? (
        !loadError && <p role="status" className="flex items-center gap-2 text-sm font-bold text-black/70"><Loader2 size={16} className="animate-spin" /> Đang tải…</p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section className="neo-box-no-hover space-y-4 bg-white p-4 sm:p-5">
            <h2 className="text-base font-black text-black">Danh sách tiêu chí ({criteria.length})</h2>
            <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="min-w-0 flex-1 text-xs font-bold text-black">
                Tên tiêu chí
                <input value={name} maxLength={MAX_CRITERION_NAME_LENGTH} onChange={(event) => setName(event.target.value)}
                  placeholder="Ví dụ: Chibi, hoạt ảnh lửa" className={`mt-1 ${input}`} />
              </label>
              <button type="submit" disabled={busy || !name.trim()} className="btn-primary min-h-11 px-4 text-xs font-black disabled:opacity-50">Thêm</button>
            </form>
            {!dialog && errorBox}
            {criteria.length === 0 ? (
              <p className="py-2 text-sm font-medium text-black/65">Chưa có tiêu chí nào.</p>
            ) : (
              <ul className="divide-y-2 divide-black/10 border-t-2 border-black/10">
                {criteria.map((criterion) => (
                  <li key={criterion.criterionId} className="flex items-center justify-between gap-2 py-1.5">
                    <span className="min-w-0 break-words text-sm font-bold text-black">{criterion.name}</span>
                    <span className="flex shrink-0 gap-1">
                      <button type="button" onClick={() => open({ kind: "rename", criterion })} aria-label={`Đổi tên ${criterion.name}`} title="Đổi tên"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center text-black hover:bg-black/10"><Pencil size={15} /></button>
                      <button type="button" onClick={() => open({ kind: "delete", criterion })} aria-label={`Xóa ${criterion.name}`} title="Xóa"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center text-red-700 hover:bg-red-50"><Trash2 size={15} /></button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="neo-box-no-hover space-y-4 bg-white p-4 sm:p-5">
            <h2 className="text-base font-black text-black">Họa sĩ ({designers.length})</h2>
            {designers.length === 0 ? (
              <p className="py-2 text-sm font-medium text-black/65">Chưa có họa sĩ đang hoạt động.</p>
            ) : (
              <ul className="divide-y-2 divide-black/10 border-t-2 border-black/10">
                {designers.map((designer) => (
                  <li key={designer.designerId} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold text-black">{designer.fullName}</p>
                      <p className="text-xs font-bold text-primary-ink">Đã cộng {spentPoints(toAllocation(designer.criteria))}/{designer.totalPoints ?? 0} điểm</p>
                      <p className="break-words text-xs font-medium text-black/65">
                        {designer.criteria?.length ? designer.criteria.map((item) => `${item.name} ${item.points}`).join(", ") : "Chưa cộng điểm kỹ năng"}
                      </p>
                    </div>
                    <button type="button" onClick={() => open({ kind: "designer", designer })} aria-label={`Cộng điểm kỹ năng của ${designer.fullName}`}
                      className="btn-secondary min-h-9 shrink-0 px-3! py-1! text-xs font-bold">Cộng điểm</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {dialog && (
        <NeoDialog
          title={dialog.kind === "rename" ? "Đổi tên tiêu chí" : dialog.kind === "delete" ? "Xóa tiêu chí?" : `Điểm kỹ năng của ${dialog.designer.fullName}`}
          description={dialog.kind === "delete"
            ? `"${dialog.criterion.name}" sẽ không còn để chọn. Yêu cầu đã phân công vẫn giữ tên này; thêm lại đúng tên thì họa sĩ có lại điểm đã cộng.`
            : dialog.kind === "designer" ? "Điểm đã lưu không rút lại được." : undefined}
          size="sm"
          busy={busy}
          onClose={close}
          footer={
            <>
              <button type="button" disabled={busy} onClick={close} className="btn-secondary px-4 py-2 text-xs font-bold">Hủy</button>
              <button type="button" disabled={busy || overspent || unchanged || (dialog.kind === "rename" && !draftName.trim())} onClick={confirm}
                className={`${dialog.kind === "delete" ? "btn-danger" : "btn-primary"} px-4 py-2 text-xs font-black disabled:opacity-50`}>
                {busy ? "Đang lưu…" : dialog.kind === "delete" ? "Xóa tiêu chí" : "Lưu"}
              </button>
            </>
          }
        >
          <div className="space-y-3">
            {dialog.kind === "rename" && (
              <input value={draftName} maxLength={MAX_CRITERION_NAME_LENGTH} onChange={(event) => setDraftName(event.target.value)}
                aria-label="Tên tiêu chí" className={input} />
            )}
            {dialog.kind === "designer" && (criteria?.length
              ? <SkillPointsEditor criteria={criteria} points={draftPoints} saved={toAllocation(dialog.designer.criteria)} total={dialog.designer.totalPoints ?? 0} onChange={setDraftPoints} disabled={busy} />
              : <p className="text-sm font-medium text-black/65">Hãy thêm tiêu chí vào danh sách trước.</p>)}
            {errorBox}
          </div>
        </NeoDialog>
      )}
    </div>
  );
}
