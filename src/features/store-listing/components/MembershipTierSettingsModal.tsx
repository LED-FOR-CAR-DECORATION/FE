"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Crown, Loader2 } from "lucide-react";
import StoreModal from "./StoreModal";
import MemberAvatar from "@/features/membership/components/MemberAvatar";
import TierBadge from "@/features/membership/components/TierBadge";
import { TIER_LABEL, TIER_ORDER, type MemberTier } from "@/features/membership/tier";
import { saveTierSettings, type TierSetting } from "@/features/membership/tierSettings";
import { useSetTierSettings, useTierSettings } from "@/features/membership/useTierLook";

const MAX_NAME_LENGTH = 40;

/** Quản lý đổi tên hiển thị và khung của từng hạng hội viên. */
export default function MembershipTierSettingsModal({ onClose, onSaved }: { onClose: () => void; onSaved?: () => void }) {
  const current = useTierSettings();
  const setCached = useSetTierSettings();
  const [draft, setDraft] = useState<TierSetting[]>(current);
  const [touched, setTouched] = useState(false);
  // Cấu hình tải xong sau khi mở thì cập nhật bản nháp, trừ khi quản lý đã sửa.
  useEffect(() => {
    if (!touched) setDraft(current);
  }, [current, touched]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (tier: MemberTier, patch: Partial<TierSetting>) => {
    setTouched(true);
    setDraft((rows) => rows.map((row) => (row.tier === tier ? { ...row, ...patch } : row)));
  };

  async function save() {
    const blank = draft.find((row) => row.displayName.trim() === "");
    if (blank) {
      setError(`Tên hạng ${TIER_LABEL[blank.tier]} không được để trống.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      setCached(await saveTierSettings(draft));
      onSaved?.();
      onClose();
    } catch {
      setError("Lưu cấu hình hạng thất bại. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <StoreModal
      title="Cấu hình hạng hội viên"
      description="Đổi tên hiển thị và khung avatar của từng hạng. Áp dụng cho mọi gói thuộc hạng đó."
      icon={<Crown size={18} aria-hidden="true" />}
      size="lg"
      busy={saving}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="btn-secondary px-4 py-2 text-xs font-black uppercase">
            Hủy
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-black uppercase"
          >
            {saving && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
            Lưu cấu hình
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        {error && (
          <div role="alert" className="flex items-start gap-2 border-2 border-black bg-[#fee2e2] p-3 text-xs font-bold text-black">
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {draft.map((row, index) => (
          <section key={row.tier} className="border-2 border-black bg-white p-3 shadow-[2px_2px_0_0_#000]">
            <div className="flex flex-wrap items-start gap-4">
              <div className="flex w-24 shrink-0 flex-col items-center gap-2 pt-3">
                <MemberAvatar initial="K" tier={row.tier} frame={row.frameStyle} size={56} />
                <TierBadge tier={row.tier} frame={row.frameStyle} label={row.displayName.trim() || TIER_LABEL[row.tier]} />
              </div>
              <div className="min-w-0 flex-1 space-y-3">
                <p className="text-[11px] font-black uppercase tracking-wider text-text-muted">
                  Hạng {index + 1} / {draft.length} {index === draft.length - 1 ? "(cao nhất)" : index === 0 ? "(thấp nhất)" : ""}
                </p>
                <div>
                  <label htmlFor={`tier-name-${row.tier}`} className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
                    Tên hiển thị
                  </label>
                  <input
                    id={`tier-name-${row.tier}`}
                    type="text"
                    maxLength={MAX_NAME_LENGTH}
                    value={row.displayName}
                    onChange={(event) => update(row.tier, { displayName: event.target.value })}
                    className="w-full border-2 border-black bg-gray-50 px-3 py-1.5 text-sm font-bold uppercase text-black focus:bg-white focus:outline-2 focus:outline-offset-2 focus:outline-black sm:w-64"
                  />
                </div>
                <div>
                  <p className="mb-1 text-xs font-black uppercase tracking-wide text-black">Khung</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`Khung của hạng ${row.displayName}`}>
                    {TIER_ORDER.map((frame) => {
                      const selected = row.frameStyle === frame;
                      return (
                        <button
                          key={frame}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`Khung ${TIER_LABEL[frame]}`}
                          onClick={() => update(row.tier, { frameStyle: frame })}
                          className={`flex flex-col items-center gap-1 border-2 px-2 pb-1.5 pt-4 text-[10px] font-black uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                            selected ? "border-black bg-primary/30 shadow-[2px_2px_0_0_#000]" : "border-gray-300 bg-gray-50 hover:border-black"
                          }`}
                        >
                          <MemberAvatar initial="K" tier={row.tier} frame={frame} size={32} />
                          {TIER_LABEL[frame]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </StoreModal>
  );
}
