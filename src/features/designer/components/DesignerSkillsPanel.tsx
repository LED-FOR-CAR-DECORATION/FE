"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { commissionErrorMessage, isRequestCancelled } from "@/features/commission/errors";
import {
  addMySkill,
  deleteMySkill,
  listMySkills,
  MAX_DESIGNER_SKILLS,
  MAX_SKILL_NAME_LENGTH,
  type DesignerSkill,
} from "../services/designer-skills.api";

export default function DesignerSkillsPanel() {
  const [skills, setSkills] = useState<DesignerSkill[] | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const query = listMySkills();
    query
      .then(({ data }) => { if (active) setSkills(data ?? []); })
      .catch((failure) => {
        if (active && !isRequestCancelled(failure)) setError(commissionErrorMessage(failure, "Không tải được danh sách kỹ năng."));
      });
    return () => { active = false; query.cancel(); };
  }, [reload]);

  async function add(event: FormEvent) {
    event.preventDefault();
    const value = name.trim();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await addMySkill(value);
      setSkills((current) => [...(current ?? []), data]);
      setName("");
    } catch (failure) {
      setError(commissionErrorMessage(failure, "Không thêm được kỹ năng."));
    } finally {
      setBusy(false);
    }
  }

  async function remove(skill: DesignerSkill) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await deleteMySkill(skill.skillId);
      setSkills((current) => (current ?? []).filter((item) => item.skillId !== skill.skillId));
    } catch (failure) {
      setError(commissionErrorMessage(failure, "Không xóa được kỹ năng."));
    } finally {
      setBusy(false);
    }
  }

  const full = (skills?.length ?? 0) >= MAX_DESIGNER_SKILLS;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-black text-black">Kỹ năng của tôi</h1>
        <p className="mt-1 text-sm font-medium text-black/70">
          Nhân viên thấy các kỹ năng này khi chọn họa sĩ cho một yêu cầu thiết kế.
        </p>
      </header>

      <section className="neo-box-no-hover space-y-4 bg-white p-4 sm:p-5">
        <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="min-w-0 flex-1 text-xs font-bold text-black">
            Tên kỹ năng
            <input
              value={name}
              maxLength={MAX_SKILL_NAME_LENGTH}
              disabled={skills === null || full}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ví dụ: Chibi, hoạt ảnh lửa, logo xe"
              className="mt-1 min-h-11 w-full border-2 border-black bg-white px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            />
          </label>
          <button
            type="submit"
            disabled={busy || skills === null || full || !name.trim()}
            className="btn-primary min-h-11 px-4 text-xs font-black disabled:cursor-not-allowed disabled:opacity-50"
          >
            Thêm kỹ năng
          </button>
        </form>

        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 border-2 border-red-600 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
            <span>{error}</span>
            {skills === null && (
              <button type="button" onClick={() => { setError(""); setReload((value) => value + 1); }} className="shrink-0 underline">
                Thử lại
              </button>
            )}
          </div>
        )}

        {skills === null ? (
          !error && (
            <p role="status" className="flex items-center gap-2 py-4 text-xs font-bold text-black/70">
              <Loader2 size={14} className="animate-spin" /> Đang tải kỹ năng…
            </p>
          )
        ) : skills.length === 0 ? (
          <p className="py-4 text-sm font-medium text-black/65">Bạn chưa khai kỹ năng nào.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <li key={skill.skillId} className="flex max-w-full items-center gap-2 border-2 border-black bg-primary/20 py-1 pl-3 pr-1 text-sm font-bold text-black">
                <span className="min-w-0 break-words">{skill.name}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => remove(skill)}
                  aria-label={`Xóa kỹ năng ${skill.name}`}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center hover:bg-black/10 disabled:opacity-50"
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {skills !== null && (
          <p className="text-xs font-medium text-black/60">{skills.length}/{MAX_DESIGNER_SKILLS} kỹ năng</p>
        )}
      </section>
    </div>
  );
}
